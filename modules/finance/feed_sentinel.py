#!/usr/bin/env python3
"""
feed_sentinel.py - Motor Cuantitativo & Cesta Semanal a Ciegas ($100 Barbell).
Monitorea y ejecuta bajo demanda (sin servidores activos 24/7):
  1. Termómetro de Régimen y Sentimiento (Fear & Greed + Temperatura de Funding).
  2. Tasas de financiamiento perpetuas (Funding Rates) en Binance vía CCXT.
  3. Contratos asimétricos en Polymarket (API Gamma) con Comité Multi-Agente (Bull/Bear/Risk Veto).
  4. Cesta Semanal Automática ("Domingo a Domingo"): modela múltiples movimientos a ciegas
     sobre $100 y audita el rendimiento real individual y consolidado contra el mercado.

Uso:
  python3 feed_sentinel.py             # Escanea mercado + audita cesta activa (o abre la 1ª / rota tras 7 días)
  python3 feed_sentinel.py --rollover  # Liquida y archiva la cesta actual con precios reales y abre nueva de $100
  python3 feed_sentinel.py --reset-week # Reinicia la cesta activa modelando nuevos movimientos desde hoy
"""

import sys
import os
import json
import argparse
import datetime
from typing import List, Dict, Any, Tuple, Optional

try:
    import requests
except ImportError:
    print("[ERROR] Falta el paquete 'requests'. Instálalo con: pip3 install requests")
    sys.exit(1)

try:
    import ccxt
except ImportError:
    print("[ERROR] Falta el paquete 'ccxt'. Instálalo con: pip3 install ccxt")
    sys.exit(1)


# Umbrales cuantitativos (Barbell Nassim Taleb)
FUNDING_APY_THRESHOLD_PERCENT = 18.0
POLYMARKET_MIN_VOLUME = 50000.0
POLYMARKET_MIN_PROB = 0.30
POLYMARKET_MAX_PROB = 0.60
TBILLS_APY = 0.045  # 4.5% anual libre de riesgo
ROUNDTRIP_FEE_PCT = 0.0016  # ~0.16% comisión estimada spot+perp con ejecución maker/limit
TARGET_CRYPTO_SYMBOLS = ["SOL/USDT:USDT", "BTC/USDT:USDT", "ETH/USDT:USDT"]

FUNDING_REFERENCE = [
    {"symbol": "SOL/USDT", "fundingRate8hPct": 0.048, "apyPct": 52.56, "markPrice": 178.50},
    {"symbol": "BTC/USDT", "fundingRate8hPct": 0.011, "apyPct": 12.04, "markPrice": 94500.0},
    {"symbol": "ETH/USDT", "fundingRate8hPct": 0.014, "apyPct": 15.33, "markPrice": 3250.0},
]

POLY_REFERENCE = [
    {
        "id": "poly-fed-swap",
        "question": "¿Recorte de 25 bps en próxima reunión FOMC de la Reserva Federal?",
        "volumeUsd": 342500.0,
        "probYesPct": 38.0,
        "priceEntry": 0.38,
        "riskReward": "1:1.63",
    },
    {
        "id": "poly-sol-etf",
        "question": "¿Aprobación ETF Spot de Solana antes de fin de año?",
        "volumeUsd": 88400.0,
        "probYesPct": 32.0,
        "priceEntry": 0.32,
        "riskReward": "1:2.13",
    },
]


def utc_now() -> datetime.datetime:
    return datetime.datetime.now(datetime.timezone.utc)


def iso_utc(dt: Optional[datetime.datetime] = None) -> str:
    target = dt or utc_now()
    return target.isoformat().replace("+00:00", "Z")


def parse_iso(ts: str) -> datetime.datetime:
    clean = ts.replace("Z", "+00:00")
    dt = datetime.datetime.fromisoformat(clean)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=datetime.timezone.utc)
    return dt


def get_current_shift_info() -> Dict[str, str]:
    hour = datetime.datetime.now().hour
    if 5 <= hour < 14:
        return {"shift": "AM", "title": "Turno AM (Apertura / 08:00)"}
    return {"shift": "PM", "title": "Turno PM (Cierre / 18:00)"}


def build_funding_committee(symbol: str, rate_8h_pct: float, apy_pct: float, is_ref: bool) -> Dict[str, Any]:
    """Comité determinista Bull / Bear / Risk Manager para Carry Delta-Neutral."""
    weekly_gross_pct = rate_8h_pct * 21  # 21 liquidaciones de 8h en 7 días
    fee_pct = ROUNDTRIP_FEE_PCT * 100
    net_7d_pct = weekly_gross_pct - fee_pct

    score = int(max(15, min(95, round(35 + (apy_pct / 25.0) * 40))))
    if rate_8h_pct <= 0:
        score = 18

    if is_ref:
        verdict = "PRECAUCIÓN"
        max_ticket = 0.0
        note = "Dato sin conexión: prohibido comprometer capital hasta sincronizar en vivo."
    elif apy_pct >= FUNDING_APY_THRESHOLD_PERCENT:
        verdict = "APROBADO"
        max_ticket = 7.50
        note = f"Supera umbral 18% APY. Ticket aprobado ${max_ticket:.2f} (50% del bolsillo Amarillo)."
    elif apy_pct >= 6.0 and net_7d_pct > 0.03:
        verdict = "PRECAUCIÓN"
        max_ticket = 5.00
        note = f"APY moderado ({apy_pct:.1f}% < 18%). Solo apto con ticket reducido (${max_ticket:.2f}) si se mantiene >7d."
    else:
        verdict = "VETADO"
        max_ticket = 0.0
        note = f"Funding neto 7d ({net_7d_pct:+.2f}%) no compensa comisiones ni supera T-Bills (4.5%)."

    return {
        "convictionScore": score,
        "bull": f"Carry neutral en {symbol}: cobra {rate_8h_pct:.4f}%/8h (~{apy_pct:.1f}% APY) sin exposición direccional.",
        "bear": f"Comisión ida/vuelta (~{fee_pct:.2f}%) come los primeros cobros; si el funding gira a negativo toca cerrar.",
        "riskManager": {
            "verdict": verdict,
            "maxTicketUsd": max_ticket,
            "kellyQuarterUsd": max_ticket,
            "note": note,
        },
    }


def build_poly_committee(prob_yes: float, vol_usd: float, is_ref: bool) -> Dict[str, Any]:
    """Comité determinista Bull / Bear / Risk Manager para Contratos Convexos Polymarket."""
    b = (1.0 - prob_yes) / max(prob_yes, 0.01)  # pago neto por $1 arriesgado
    # Asumimos prima mínima de información +6% sobre precio implícito para dimensionar 1/4 Kelly acotado
    assumed_edge_p = min(0.85, prob_yes + 0.07)
    q = 1.0 - assumed_edge_p
    full_kelly = max(0.0, (b * assumed_edge_p - q) / max(b, 0.01))
    quarter_kelly_usd = round(min(2.50, 100.0 * full_kelly * 0.25), 2)

    liq_bonus = 12 if vol_usd >= 250000 else (6 if vol_usd >= 100000 else 0)
    asymmetry_bonus = int(min(30, max(0, (b - 1.0) * 18)))
    score = int(max(30, min(92, 48 + liq_bonus + asymmetry_bonus)))

    if is_ref:
        verdict = "VETADO"
        max_ticket = 0.0
        note = "Contrato de referencia offline. No operable."
    elif b >= 1.20 and vol_usd >= POLYMARKET_MIN_VOLUME:
        verdict = "APROBADO"
        max_ticket = max(1.25, min(2.50, quarter_kelly_usd or 1.50))
        note = f"Liquidez ${vol_usd:,.0f} y pago 1:{b:.2f}. Tope 1/4 Kelly: ${max_ticket:.2f} (<=2.5% cartera)."
    else:
        verdict = "PRECAUCIÓN"
        max_ticket = 1.00
        note = f"Asimetría justa (1:{b:.2f}). Limitar exposición a micro-ticket de $1.00."

    return {
        "convictionScore": score,
        "bull": f"Pago convexo 1:{b:.2f} entrando a {prob_yes*100:.1f}¢ con liquidez validada (${vol_usd:,.0f}).",
        "bear": f"Riesgo binario de pérdida del 100% del ticket; el precio de {prob_yes*100:.1f}% refleja consenso actual.",
        "riskManager": {
            "verdict": verdict,
            "maxTicketUsd": round(max_ticket, 2),
            "kellyQuarterUsd": quarter_kelly_usd,
            "note": note,
        },
    }


def fetch_binance_funding_rates() -> Tuple[List[Dict[str, Any]], str, Optional[Any]]:
    """Devuelve (datos, fuente, instancia_exchange)."""
    opportunities: List[Dict[str, Any]] = []
    print("\n🔍 [1/3] Consultando tasas de financiamiento (Funding Rates) en Binance...")
    exchange = None

    try:
        exchange = ccxt.binance({"enableRateLimit": True, "options": {"defaultType": "swap"}})
        for symbol in TARGET_CRYPTO_SYMBOLS:
            try:
                info = exchange.fetch_funding_rate(symbol)
                rate = float(info.get("fundingRate") or 0.0)
                mark_price = float(info.get("markPrice") or info.get("indexPrice") or 0.0)
                rate_8h_pct = round(rate * 100.0, 4)
                apy_pct = round(rate * 3 * 365 * 100.0, 2)
                clean_sym = symbol.split(":")[0]
                opportunities.append({
                    "symbol": clean_sym,
                    "ccxtSymbol": symbol,
                    "fundingRate8hPct": rate_8h_pct,
                    "apyPct": apy_pct,
                    "markPrice": round(mark_price, 2),
                    "isAttractive": apy_pct >= FUNDING_APY_THRESHOLD_PERCENT,
                    "isReference": False,
                    "agentCommittee": build_funding_committee(clean_sym, rate_8h_pct, apy_pct, False),
                })
            except Exception as e:
                print(f"⚠️  Sin dato en vivo para {symbol}: {e}")
    except Exception as e:
        print(f"⚠️  Aviso CCXT: {e}")

    if opportunities:
        return opportunities, "live", exchange

    print("⚠️  Sin conexión a Binance: se guardan datos de REFERENCIA.")
    ref = []
    for item in FUNDING_REFERENCE:
        ref.append({
            **item,
            "ccxtSymbol": f"{item['symbol']}:USDT",
            "isAttractive": False,
            "isReference": True,
            "agentCommittee": build_funding_committee(item["symbol"], item["fundingRate8hPct"], item["apyPct"], True),
        })
    return ref, "reference", None


def fetch_polymarket_events() -> Tuple[List[Dict[str, Any]], str]:
    """Devuelve (contratos_filtrados, fuente)."""
    opportunities: List[Dict[str, Any]] = []
    print("🔍 [2/3] Consultando contratos convexos en Polymarket (API Gamma)...")

    url = "https://gamma-api.polymarket.com/markets"
    params = {
        "limit": 50,
        "active": "true",
        "closed": "false",
        "order": "volumeNum",
        "ascending": "false",
    }
    headers = {"User-Agent": "AsymmetricPortfolioSentinel/2.0", "Accept": "application/json"}

    try:
        response = requests.get(url, params=params, headers=headers, timeout=10)
        response.raise_for_status()
        for m in response.json():
            vol = float(m.get("volumeNum") or m.get("volume") or 0.0)
            if vol < POLYMARKET_MIN_VOLUME:
                continue

            outcome_prices = m.get("outcomePrices")
            question = m.get("question", "Mercado Polymarket")
            if isinstance(outcome_prices, str):
                try:
                    outcome_prices = json.loads(outcome_prices)
                except Exception:
                    outcome_prices = []
            if not outcome_prices:
                continue
            try:
                prob_yes = float(outcome_prices[0])
            except (ValueError, TypeError):
                continue

            if POLYMARKET_MIN_PROB <= prob_yes <= POLYMARKET_MAX_PROB:
                rr_ratio = round((1.0 - prob_yes) / prob_yes, 2)
                opportunities.append({
                    "id": str(m.get("id", "poly-market")),
                    "slug": str(m.get("slug", "")),
                    "question": question[:90] + ("..." if len(question) > 90 else ""),
                    "volumeUsd": round(vol, 2),
                    "probYesPct": round(prob_yes * 100, 1),
                    "priceEntry": round(prob_yes, 4),
                    "riskReward": f"1:{rr_ratio}",
                    "endDate": str(m.get("endDateIso") or m.get("endDate") or "")[:10],
                    "isAttractive": True,
                    "isReference": False,
                    "agentCommittee": build_poly_committee(prob_yes, vol, False),
                })

        # Ordenar por convicción y volumen para priorizar las mejores oportunidades reales
        opportunities.sort(
            key=lambda x: (x["agentCommittee"]["convictionScore"], x["volumeUsd"]),
            reverse=True,
        )
        return opportunities[:8], "live"
    except Exception as e:
        print(f"⚠️  Aviso Polymarket: {e}. Se guardan contratos de REFERENCIA.")
        ref = []
        for item in POLY_REFERENCE:
            ref.append({
                **item,
                "slug": "",
                "endDate": "",
                "isAttractive": False,
                "isReference": True,
                "agentCommittee": build_poly_committee(item["priceEntry"], item["volumeUsd"], True),
            })
        return ref, "reference"


def fetch_market_regime(
    funding: List[Dict[str, Any]],
    funding_source: str,
    poly: List[Dict[str, Any]],
) -> Dict[str, Any]:
    """Calcula el Termómetro de Régimen y Sentimiento (0-100)."""
    print("🔍 [3/3] Evaluando Régimen Macro y Sentimiento (Fear & Greed + Funding)...")
    fng_val: Optional[int] = None
    try:
        r = requests.get("https://api.alternative.me/fng/?limit=1", timeout=6)
        if r.ok:
            data = r.json().get("data", [])
            if data:
                fng_val = int(data[0].get("value"))
    except Exception as e:
        print(f"⚠️  Fear & Greed no disponible ({e}), usando solo temperatura de funding.")

    live_funding = [f["apyPct"] for f in funding if not f.get("isReference")]
    avg_apy = round(sum(live_funding) / len(live_funding), 2) if live_funding else 0.0

    # Normalizar APY a escala 0..100 (0% APY -> 35, 25% APY -> 85)
    funding_heat = max(10, min(95, int(round(35 + avg_apy * 2.0))))
    score = int(round(0.6 * fng_val + 0.4 * funding_heat)) if fng_val is not None else funding_heat
    is_ref = fng_val is None and funding_source != "live"

    if avg_apy >= FUNDING_APY_THRESHOLD_PERCENT or score >= 68:
        label = "EUFORIA APALANCADA"
        favored = "delta_neutral"
        summary = (
            f"Sentimiento caliente ({score}/100) y funding medio {avg_apy:.1f}% APY: "
            "escenario óptimo para cobrar primas en Cripto Delta-Neutral."
        )
    elif score <= 30:
        label = "MIEDO EXTREMO"
        favored = "dry_powder" if not poly else "prediction_markets"
        summary = (
            f"Aversión al riesgo elevada ({score}/100): blindar el 60% en Pólvora Seca y "
            "solo picar contratos binarios muy castigados."
        )
    elif any(not p.get("isReference") for p in poly):
        label = "NEUTRAL SELECTIVO"
        favored = "prediction_markets"
        summary = (
            f"Régimen equilibrado ({score}/100, funding {avg_apy:.1f}% APY): sin euforia en futuros; "
            "alfa concentrado en eventos puntuales de Polymarket."
        )
    else:
        label = "DEFENSIVO / CALMA"
        favored = "dry_powder"
        summary = (
            f"Baja dispersión ({score}/100, funding {avg_apy:.1f}% APY): T-Bills al 4.5% "
            "supera el riesgo de forzar operaciones."
        )

    return {
        "score": score,
        "label": label,
        "favoredSegment": favored,
        "fearGreedValue": fng_val,
        "avgFundingApyPct": avg_apy,
        "summary": summary,
        "isReference": is_ref,
    }


def create_blind_weekly_basket(
    week_number: int,
    funding: List[Dict[str, Any]],
    poly: List[Dict[str, Any]],
    regime: Dict[str, Any],
) -> Dict[str, Any]:
    """Modela automáticamente una Cesta Semanal a Ciegas de $100 con múltiples movimientos."""
    now = utc_now()
    target_close = now + datetime.timedelta(days=7)
    positions: List[Dict[str, Any]] = []

    # 1. Bolsillo Azul Intocable: $60.00 en T-Bills
    positions.append({
        "id": f"wk{week_number}-tbills-core",
        "category": "dry_powder",
        "ticker": "US-TBILLS-60",
        "title": "Reserva Intocable Pólvora Seca (T-Bills 4.5% APY)",
        "allocatedUsd": 60.00,
        "entryMetricLabel": "4.50% APY",
        "currentMetricLabel": "4.50% APY",
        "entryValue": 1.0,
        "currentValue": 1.0,
        "pnlUsd": 0.0,
        "pnlPct": 0.0,
        "status": "OPEN",
        "committeeScore": 95,
        "auditNote": "Ancla Barbell (60%): devenga interés diario libre de riesgo.",
    })

    satellite_used = 0.0

    # 2. Satélite Amarillo (Delta-Neutral): elegir hasta 2 pares con funding positivo en vivo
    live_pos_funding = [
        f for f in funding if not f.get("isReference") and f.get("fundingRate8hPct", 0) > 0.002
    ]
    live_pos_funding.sort(key=lambda x: x["apyPct"], reverse=True)

    for idx, f in enumerate(live_pos_funding[:2]):
        ticket = 7.50 if f["apyPct"] >= FUNDING_APY_THRESHOLD_PERCENT else 5.00
        if satellite_used + ticket > 40.0:
            break
        satellite_used += ticket
        base_coin = f["symbol"].split("/")[0]
        positions.append({
            "id": f"wk{week_number}-carry-{base_coin.lower()}",
            "category": "delta_neutral",
            "ticker": f"{base_coin}-CARRY",
            "ccxtSymbol": f.get("ccxtSymbol", f"{f['symbol']}:USDT"),
            "title": f"Carry Spot+Short Perp {f['symbol']} (Binance)",
            "allocatedUsd": round(ticket, 2),
            "entryMetricLabel": f"{f['fundingRate8hPct']:.4f}%/8h ({f['apyPct']:.1f}% APY)",
            "currentMetricLabel": f"{f['fundingRate8hPct']:.4f}%/8h ({f['apyPct']:.1f}% APY)",
            "entryValue": f["fundingRate8hPct"],
            "currentValue": f["fundingRate8hPct"],
            "entrySpotPrice": f.get("markPrice", 0.0),
            "pnlUsd": 0.0,
            "pnlPct": 0.0,
            "settlementsCount": 0,
            "status": "OPEN",
            "committeeScore": f["agentCommittee"]["convictionScore"],
            "auditNote": "Abierta a ciegas: se sumarán los pagos reales de funding cada 8h en Binance.",
        })

    # 3. Satélite Rojo (Polymarket): hasta 3 contratos reales distintos para diversificar eventos binarios
    live_poly = [p for p in poly if not p.get("isReference")]
    poly_tickets = [2.00, 1.50, 1.50]  # Suma exacta $5.00 (tope 5% del portafolio)
    for idx, p in enumerate(live_poly[:3]):
        ticket = poly_tickets[idx]
        if satellite_used + ticket > 40.0:
            break
        satellite_used += ticket
        positions.append({
            "id": f"wk{week_number}-poly-{p['id']}",
            "marketId": p["id"],
            "category": "prediction_markets",
            "ticker": f"POLY-{p['id'][:6].upper()}",
            "title": p["question"],
            "allocatedUsd": round(ticket, 2),
            "entryMetricLabel": f"Sí @ {p['probYesPct']:.1f}¢ ({p['riskReward']})",
            "currentMetricLabel": f"Sí @ {p['probYesPct']:.1f}¢",
            "entryValue": p["priceEntry"],
            "currentValue": p["priceEntry"],
            "pnlUsd": 0.0,
            "pnlPct": 0.0,
            "status": "OPEN",
            "committeeScore": p["agentCommittee"]["convictionScore"],
            "auditNote": "Abierta a ciegas: se evaluará cotización/resolución real en API Gamma.",
        })

    # 4. Capital satélite restante en espera (Pólvora Seca táctica remunerada para cuadrar $100.00 exactos)
    idle_satellite = round(40.0 - satellite_used, 2)
    if idle_satellite > 0:
        positions.append({
            "id": f"wk{week_number}-sat-cash",
            "category": "dry_powder",
            "ticker": "SAT-LIQUIDITY",
            "title": "Munición Satélite en Espera (T-Bills 4.5% APY)",
            "allocatedUsd": idle_satellite,
            "entryMetricLabel": "4.50% APY",
            "currentMetricLabel": "4.50% APY",
            "entryValue": 1.0,
            "currentValue": 1.0,
            "pnlUsd": 0.0,
            "pnlPct": 0.0,
            "status": "OPEN",
            "committeeScore": 88,
            "auditNote": "Capital no forzado: rinde 4.5% anual mientras espera catalizadores A+.",
        })

    return {
        "weekId": f"SPRINT-W{week_number:02d}",
        "weekNumber": week_number,
        "openedAt": iso_utc(now),
        "targetCloseAt": iso_utc(target_close),
        "lastAuditedAt": iso_utc(now),
        "status": "ACTIVE",
        "regimeAtOpen": regime["label"],
        "initialCapital": 100.00,
        "daysElapsed": 0.0,
        "positions": positions,
        "summary": {
            "currentTotalValue": 100.00,
            "totalPnlUsd": 0.0,
            "totalReturnPct": 0.0,
            "passiveBenchmarkValue": 100.00,
            "passiveBenchmarkPnlUsd": 0.0,
            "alphaVsBenchmarkUsd": 0.0,
            "winnersCount": 0,
            "losersCount": 0,
            "activeRiskPositions": sum(1 for pos in positions if pos["category"] != "dry_powder"),
        },
    }


def audit_weekly_basket(
    basket: Dict[str, Any],
    exchange: Optional[Any],
    current_funding: List[Dict[str, Any]],
    close_basket: bool = False,
) -> Dict[str, Any]:
    """Evalúa cada movimiento de la cesta por separado contra precios/pagos reales de hoy."""
    now = utc_now()
    opened_dt = parse_iso(basket["openedAt"])
    elapsed_seconds = max(0.0, (now - opened_dt).total_seconds())
    days_elapsed = round(elapsed_seconds / 86400.0, 3)
    opened_ms = int(opened_dt.timestamp() * 1000)

    funding_map = {f["symbol"].split("/")[0]: f for f in current_funding}
    headers = {"User-Agent": "AsymmetricPortfolioSentinel/2.0", "Accept": "application/json"}

    total_pnl = 0.0
    winners = 0
    losers = 0

    for pos in basket["positions"]:
        alloc = float(pos["allocatedUsd"])
        cat = pos["category"]

        if cat == "dry_powder":
            pnl = round(alloc * TBILLS_APY * (days_elapsed / 365.0), 4)
            pos["pnlUsd"] = round(pnl, 2)
            pos["pnlPct"] = round((pnl / alloc) * 100.0, 3) if alloc > 0 else 0.0
            pos["currentMetricLabel"] = f"4.50% APY ({days_elapsed:.1f}d)"
            pos["auditNote"] = f"Rendimiento acumulado libre de riesgo en {days_elapsed:.1f} días."
            if close_basket:
                pos["status"] = "CLOSED"

        elif cat == "delta_neutral":
            ccxt_sym = pos.get("ccxtSymbol", "SOL/USDT:USDT")
            base_coin = pos["ticker"].split("-")[0]
            cum_rate = 0.0
            settlements = 0

            if exchange is not None and elapsed_seconds >= 3600:
                try:
                    hist = exchange.fetch_funding_rate_history(ccxt_sym, since=opened_ms, limit=50)
                    valid = [h for h in hist if (h.get("timestamp") or 0) >= opened_ms]
                    settlements = len(valid)
                    cum_rate = sum(float(h.get("fundingRate") or 0.0) for h in valid)
                except Exception:
                    settlements = 0

            cur_f = funding_map.get(base_coin)
            cur_rate_pct = cur_f["fundingRate8hPct"] if cur_f else float(pos["entryValue"])
            cur_apy = cur_f["apyPct"] if cur_f else round(cur_rate_pct * 3 * 365, 2)
            pos["currentValue"] = cur_rate_pct
            pos["currentMetricLabel"] = f"{cur_rate_pct:.4f}%/8h ({cur_apy:.1f}% APY)"

            if settlements > 0:
                gross_usd = alloc * cum_rate
                # Amortizamos comisión de entrada/salida proporcional a la semana (100% al cerrar)
                fee_factor = 1.0 if close_basket or days_elapsed >= 3.0 else (days_elapsed / 3.0)
                fees_usd = alloc * ROUNDTRIP_FEE_PCT * min(1.0, fee_factor)
                pnl = gross_usd - fees_usd
                pos["settlementsCount"] = settlements
                pos["auditNote"] = (
                    f"{settlements} cobros reales de 8h en Binance (bruto ${gross_usd:+.3f}, "
                    f"costes est. -${fees_usd:.3f})."
                )
            else:
                # Devengo mark-to-market antes del primer corte de 8h
                est_periods = elapsed_seconds / (8 * 3600.0)
                pnl = alloc * (cur_rate_pct / 100.0) * est_periods
                pos["settlementsCount"] = 0
                pos["auditNote"] = (
                    f"En vuelo ({days_elapsed*24:.1f}h): esperando cortes de liquidación de 8h en Binance."
                )

            pos["pnlUsd"] = round(pnl, 2)
            pos["pnlPct"] = round((pnl / alloc) * 100.0, 2) if alloc > 0 else 0.0
            if close_basket:
                pos["status"] = "CLOSED"

        elif cat == "prediction_markets":
            market_id = pos.get("marketId")
            entry_price = float(pos["entryValue"])
            cur_price = float(pos.get("currentValue", entry_price))
            is_closed_market = False

            if market_id and not str(market_id).startswith("poly-"):
                try:
                    resp = requests.get(
                        f"https://gamma-api.polymarket.com/markets/{market_id}",
                        headers=headers,
                        timeout=7,
                    )
                    if resp.ok:
                        mdata = resp.json()
                        raw_prices = mdata.get("outcomePrices")
                        if isinstance(raw_prices, str):
                            raw_prices = json.loads(raw_prices)
                        if raw_prices:
                            cur_price = float(raw_prices[0])
                        is_closed_market = bool(mdata.get("closed"))
                except Exception:
                    pass

            pos["currentValue"] = round(cur_price, 4)
            pos["currentMetricLabel"] = (
                f"Resuelto @ {cur_price*100:.1f}¢" if is_closed_market else f"Sí @ {cur_price*100:.1f}¢"
            )
            pnl = alloc * ((cur_price - entry_price) / entry_price) if entry_price > 0 else 0.0
            pos["pnlUsd"] = round(pnl, 2)
            pos["pnlPct"] = round(((cur_price - entry_price) / entry_price) * 100.0, 2) if entry_price > 0 else 0.0
            pos["auditNote"] = (
                f"Entrada {entry_price*100:.1f}¢ → Actual {cur_price*100:.1f}¢ en Polymarket."
            )
            if is_closed_market or close_basket:
                pos["status"] = "CLOSED"

        total_pnl += pos["pnlUsd"]
        if cat != "dry_powder":
            if pos["pnlUsd"] > 0.005:
                winners += 1
            elif pos["pnlUsd"] < -0.005:
                losers += 1

    total_pnl = round(total_pnl, 2)
    current_total = round(100.0 + total_pnl, 2)
    passive_pnl = round(100.0 * TBILLS_APY * (days_elapsed / 365.0), 2)
    passive_val = round(100.0 + passive_pnl, 2)
    alpha_usd = round(current_total - passive_val, 2)

    basket["daysElapsed"] = round(days_elapsed, 2)
    basket["lastAuditedAt"] = iso_utc(now)
    if close_basket:
        basket["status"] = "CLOSED"
        basket["closedAt"] = iso_utc(now)

    basket["summary"] = {
        "currentTotalValue": current_total,
        "totalPnlUsd": total_pnl,
        "totalReturnPct": total_pnl,  # Sobre base $100, $1 = 1%
        "passiveBenchmarkValue": passive_val,
        "passiveBenchmarkPnlUsd": passive_pnl,
        "alphaVsBenchmarkUsd": alpha_usd,
        "winnersCount": winners,
        "losersCount": losers,
        "activeRiskPositions": sum(1 for p in basket["positions"] if p["category"] != "dry_powder"),
    }
    return basket


def resolve_output_paths() -> Tuple[List[str], str]:
    """Detecta si corre en el monorepo Jarvis o en 03_inversiones y devuelve rutas destino."""
    script_dir = os.path.dirname(os.path.abspath(__file__))
    parent_dir = os.path.abspath(os.path.join(script_dir, ".."))
    grandparent_dir = os.path.abspath(os.path.join(script_dir, "..", ".."))

    feed_paths: List[str] = []
    # Caso 1: Monorepo Jarvis (modules/finance/feed_sentinel.py)
    if os.path.basename(script_dir) == "finance" and os.path.basename(parent_dir) == "modules":
        data_dir = os.path.join(script_dir, "data")
        os.makedirs(data_dir, exist_ok=True)
        feed_paths.append(os.path.join(data_dir, "sentinel_feed.json"))
        web_public_data = os.path.join(grandparent_dir, "web", "public", "data")
        if os.path.isdir(os.path.join(grandparent_dir, "web")):
            os.makedirs(web_public_data, exist_ok=True)
            feed_paths.append(os.path.join(web_public_data, "sentinel_feed.json"))
        state_path = os.path.join(data_dir, "weekly_baskets.json")
    else:
        # Caso 2: Proyecto standalone 03_inversiones (backend/feed_sentinel.py)
        pub_dir = os.path.join(parent_dir, "public")
        os.makedirs(pub_dir, exist_ok=True)
        feed_paths.append(os.path.join(pub_dir, "sentinel_feed.json"))
        state_path = os.path.join(pub_dir, "weekly_baskets.json")

    return feed_paths, state_path


def manage_weekly_lab(
    state_path: str,
    funding: List[Dict[str, Any]],
    poly: List[Dict[str, Any]],
    regime: Dict[str, Any],
    exchange: Optional[Any],
    rollover: bool = False,
    reset_week: bool = False,
) -> Dict[str, Any]:
    """Gestiona el ciclo Domingo -> Domingo de cestas semanales de $100."""
    store: Dict[str, Any] = {"activeBasket": None, "completedWeeks": []}
    if os.path.exists(state_path):
        try:
            with open(state_path, "r", encoding="utf-8") as f:
                store = json.load(f)
        except Exception:
            store = {"activeBasket": None, "completedWeeks": []}

    completed: List[Dict[str, Any]] = store.get("completedWeeks") or []
    active = store.get("activeBasket")

    if reset_week or active is None:
        next_num = len(completed) + 1
        active = create_blind_weekly_basket(next_num, funding, poly, regime)
        print(f"🚀 Cesta Semanal #{next_num} modelada a ciegas con {len(active['positions'])} movimientos ($100.00).")
    else:
        opened_dt = parse_iso(active["openedAt"])
        age_days = (utc_now() - opened_dt).total_seconds() / 86400.0
        should_close = rollover or age_days >= 7.0

        active = audit_weekly_basket(active, exchange, funding, close_basket=should_close)
        s = active["summary"]
        print(
            f"📊 Auditoría {active['weekId']} ({active['daysElapsed']:.2f}d): "
            f"Total ${s['currentTotalValue']:.2f} ({s['totalPnlUsd']:+.2f}$) | "
            f"Alfa vs T-Bills: {s['alphaVsBenchmarkUsd']:+.2f}$"
        )

        if should_close:
            completed.insert(0, active)
            completed = completed[:12]  # conservar últimas 12 semanas
            next_num = active.get("weekNumber", len(completed)) + 1
            active = create_blind_weekly_basket(next_num, funding, poly, regime)
            print(f"🔄 Semana cerrada y archivada. Abierta nueva cesta {active['weekId']} ($100.00).")

    out_store = {"activeBasket": active, "completedWeeks": completed}
    try:
        with open(state_path, "w", encoding="utf-8") as f:
            json.dump(out_store, f, indent=2, ensure_ascii=False)
    except Exception as e:
        print(f"⚠️  No se pudo guardar {state_path}: {e}")

    return out_store


def main():
    parser = argparse.ArgumentParser(description="Sentinel Quant & Weekly Blind Portfolio Engine")
    parser.add_argument("--rollover", action="store_true", help="Liquida la semana actual con mercado real y abre una nueva cesta de $100")
    parser.add_argument("--reset-week", action="store_true", help="Reinicia la cesta activa desde hoy con $100")
    args = parser.parse_args()

    shift_info = get_current_shift_info()
    funding, funding_source, exchange = fetch_binance_funding_rates()
    poly, poly_source = fetch_polymarket_events()
    regime = fetch_market_regime(funding, funding_source, poly)

    feed_paths, state_path = resolve_output_paths()
    weekly_lab = manage_weekly_lab(
        state_path=state_path,
        funding=funding,
        poly=poly,
        regime=regime,
        exchange=exchange,
        rollover=args.rollover,
        reset_week=args.reset_week,
    )

    live_attractive = sum(
        1 for f in funding if f.get("isAttractive") and not f.get("isReference")
    ) + sum(1 for p in poly if p.get("isAttractive") and not p.get("isReference"))

    all_live = funding_source == "live" and poly_source == "live"
    all_reference = funding_source != "live" and poly_source != "live"
    data_mode = "live" if all_live else ("reference" if all_reference else "partial")

    if live_attractive > 0:
        traffic_light = "VERDE"
        verdict_title = f"Semáforo VERDE — {live_attractive} Anomalías Convexas Activas ({shift_info['shift']})"
        verdict_summary = (
            f"Comité Multi-Agente detectó {live_attractive} oportunidades reales con +EV. "
            f"Régimen: {regime['label']}."
        )
    elif all_live:
        traffic_light = "ROJO"
        verdict_title = f"Semáforo ROJO — Preservación en Pólvora Seca ({shift_info['shift']})"
        verdict_summary = "Sin anomalías que superen el filtro del Risk Manager. Mantener T-Bills (+4.5% APY)."
    else:
        traffic_light = "AMARILLO"
        verdict_title = f"Semáforo AMARILLO — Telemetría Parcial ({shift_info['shift']})"
        verdict_summary = "Una o más fuentes en modo referencia; verificar conexión antes de operar."

    payload = {
        "generatedAt": iso_utc(),
        "currentShift": shift_info["shift"],
        "dataMode": data_mode,
        "sources": {"funding": funding_source, "polymarket": poly_source},
        "trafficLight": traffic_light,
        "verdictTitle": verdict_title,
        "verdictSummary": verdict_summary,
        "marketRegime": regime,
        "cryptoFunding": funding,
        "polymarketEvents": poly,
        "weeklyLab": weekly_lab,
    }

    for out_file in feed_paths:
        try:
            with open(out_file, "w", encoding="utf-8") as f:
                json.dump(payload, f, indent=2, ensure_ascii=False)
            print(f"✅ Feed sincronizado ({data_mode}): {out_file}")
        except Exception as e:
            print(f"⚠️  Error escribiendo {out_file}: {e}")


if __name__ == "__main__":
    main()
