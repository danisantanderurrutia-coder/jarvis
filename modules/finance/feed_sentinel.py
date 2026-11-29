#!/usr/bin/env python3
"""
feed_sentinel.py - Sentinel de Oportunidades Asimétricas para Portafolio $100.
Monitorea:
  1. Tasas de financiamiento perpetuas (Funding Rates) en Binance vía CCXT.
  2. Mercados de predicción en Polymarket (API Gamma).

Exporta automáticamente el veredicto y los datos en vivo a `public/sentinel_feed.json`
para sincronización directa con el frontend React.
"""

import sys
import os
import json
import datetime
from typing import List, Dict, Any, Tuple

try:
    import requests
except ImportError:
    print("[ERROR] Falta el paquete 'requests'. Instálalo con: pip install requests")
    sys.exit(1)

try:
    import ccxt
except ImportError:
    print("[ERROR] Falta el paquete 'ccxt'. Instálalo con: pip install ccxt")
    sys.exit(1)


# Configuración de Umbrales Asimétricos
FUNDING_APY_THRESHOLD_PERCENT = 18.0
POLYMARKET_MIN_VOLUME = 50000.0
POLYMARKET_MIN_PROB = 0.30
POLYMARKET_MAX_PROB = 0.60
TARGET_CRYPTO_SYMBOLS = ["SOL/USDT:USDT", "BTC/USDT:USDT", "ETH/USDT:USDT"]


def get_current_shift_info() -> Dict[str, str]:
    hour = datetime.datetime.now().hour
    if 5 <= hour < 14:
        return {"shift": "AM", "title": "Turno AM (Apertura / 08:00)"}
    else:
        return {"shift": "PM", "title": "Turno PM (Cierre / 18:00)"}


FUNDING_REFERENCE = [
    {'symbol': 'SOL/USDT', 'fundingRate8hPct': 0.048, 'apyPct': 52.56},
    {'symbol': 'BTC/USDT', 'fundingRate8hPct': 0.011, 'apyPct': 12.04},
    {'symbol': 'ETH/USDT', 'fundingRate8hPct': 0.014, 'apyPct': 15.33},
]

POLY_REFERENCE = [
    {'id': 'poly-fed-swap', 'question': '¿Recorte de 25 bps en próxima reunión FOMC de la Reserva Federal?',
     'volumeUsd': 342500.0, 'probYesPct': 38.0, 'priceEntry': 0.38, 'riskReward': '1:1.63'},
    {'id': 'poly-sol-etf', 'question': '¿Aprobación ETF Spot de Solana antes de fin de año?',
     'volumeUsd': 88400.0, 'probYesPct': 32.0, 'priceEntry': 0.32, 'riskReward': '1:2.13'},
]


def fetch_binance_funding_rates() -> Tuple[List[Dict[str, Any]], str]:
    """Devuelve (datos, fuente). fuente = 'live' | 'reference'.

    Solo es 'live' si Binance respondió al menos un símbolo. Los símbolos que
    fallan se omiten (no se inventan valores). Si todo falla se devuelven datos
    de REFERENCIA marcados con isReference=True y nunca atractivos.
    """
    opportunities: List[Dict[str, Any]] = []
    print("\n🔍 [1/2] Consultando tasas de financiamiento (Funding Rates) en Binance...")

    try:
        exchange = ccxt.binance({'enableRateLimit': True, 'options': {'defaultType': 'swap'}})
        for symbol in TARGET_CRYPTO_SYMBOLS:
            try:
                info = exchange.fetch_funding_rate(symbol)
                rate = info.get('fundingRate') or 0.0
                apy_pct = rate * 3 * 365 * 100.0
                opportunities.append({
                    'symbol': symbol.split(':')[0],
                    'fundingRate8hPct': round(rate * 100.0, 4),
                    'apyPct': round(apy_pct, 2),
                    'isAttractive': apy_pct >= FUNDING_APY_THRESHOLD_PERCENT,
                    'isReference': False,
                })
            except Exception as e:
                print(f"⚠️  Sin dato en vivo para {symbol}: {e}")
    except Exception as e:
        print(f"⚠️  Aviso CCXT: {e}")

    if opportunities:
        return opportunities, "live"

    print("⚠️  Sin conexión a Binance: se guardan datos de REFERENCIA (no son reales).")
    return [dict(i, isAttractive=False, isReference=True) for i in FUNDING_REFERENCE], "reference"


def fetch_polymarket_events() -> Tuple[List[Dict[str, Any]], str]:
    """Devuelve (datos, fuente). fuente = 'live' | 'reference'."""
    opportunities: List[Dict[str, Any]] = []
    print("🔍 [2/2] Consultando contratos convexos en Polymarket (API Gamma)...")

    url = "https://gamma-api.polymarket.com/markets"
    params = {"limit": 20, "active": "true", "closed": "false", "order": "volumeNum", "ascending": "false"}
    headers = {"User-Agent": "AsymmetricPortfolioSentinel/1.0", "Accept": "application/json"}

    try:
        response = requests.get(url, params=params, headers=headers, timeout=8)
        response.raise_for_status()
        for m in response.json():
            vol = float(m.get('volumeNum') or m.get('volume') or 0.0)
            if vol < POLYMARKET_MIN_VOLUME:
                continue

            outcome_prices = m.get('outcomePrices')
            question = m.get('question', 'Mercado Polymarket')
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
                continue  # sin precio válido no se inventa 50%

            if POLYMARKET_MIN_PROB <= prob_yes <= POLYMARKET_MAX_PROB:
                rr_ratio = round((1.0 - prob_yes) / prob_yes, 2)
                opportunities.append({
                    'id': str(m.get('id', 'poly-market')),
                    'question': question[:80] + ("..." if len(question) > 80 else ""),
                    'volumeUsd': vol,
                    'probYesPct': round(prob_yes * 100, 1),
                    'priceEntry': prob_yes,
                    'riskReward': f"1:{rr_ratio}",
                    'isAttractive': True,
                    'isReference': False,
                })
        return opportunities, "live"
    except Exception as e:
        print(f"⚠️  Aviso Polymarket: {e}. Se guardan contratos de REFERENCIA (no son reales).")
        return [dict(i, isAttractive=False, isReference=True) for i in POLY_REFERENCE], "reference"


def sync_to_public_json(
    shift_code: str,
    funding: List[Dict[str, Any]],
    funding_source: str,
    poly: List[Dict[str, Any]],
    poly_source: str,
):
    """Guarda el resultado en public/sentinel_feed.json para el frontend React.

    El semáforo se calcula SOLO con datos en vivo. Los datos de referencia
    (sin conexión) nunca cuentan como oportunidad.
    """
    live_attractive = sum(
        1 for f in funding if f.get('isAttractive') and not f.get('isReference')
    ) + sum(1 for p in poly if p.get('isAttractive') and not p.get('isReference'))

    all_live = funding_source == "live" and poly_source == "live"
    all_reference = funding_source != "live" and poly_source != "live"
    data_mode = "live" if all_live else ("reference" if all_reference else "partial")

    if live_attractive > 0:
        traffic_light = "VERDE"
    elif all_live:
        traffic_light = "ROJO"
    else:
        # Sin evidencia completa no se puede afirmar "no hay nada": AMARILLO.
        traffic_light = "AMARILLO"

    if traffic_light == "VERDE":
        verdict_title = f"Semáforo VERDE — Oportunidad Asimétrica Activa ({shift_code})"
        verdict_summary = (
            f"Se detectaron {live_attractive} oportunidades asimétricas con datos en vivo. "
            "Asignar ticket pequeño sin tocar el 60% de reserva."
        )
    elif traffic_light == "ROJO":
        verdict_title = f"Semáforo ROJO — Preservación 100% en Pólvora Seca ({shift_code})"
        verdict_summary = "Mercado sin anomalías cuantitativas suficientes. Mantener liquidez remunerada (+4.5% anual pasivo)."
    else:
        verdict_title = f"Semáforo AMARILLO — Datos incompletos ({shift_code})"
        verdict_summary = (
            "Sin conexión a "
            + ("ninguna fuente" if all_reference else ("Polymarket" if poly_source != "live" else "Binance"))
            + ": los valores mostrados son de referencia, no reales. No decidas con ellos."
        )

    payload = {
        "generatedAt": datetime.datetime.now(datetime.timezone.utc).isoformat().replace("+00:00", "Z"),
        "currentShift": shift_code,
        "dataMode": data_mode,
        "sources": {"funding": funding_source, "polymarket": poly_source},
        "trafficLight": traffic_light,
        "verdictTitle": verdict_title,
        "verdictSummary": verdict_summary,
        "cryptoFunding": funding,
        "polymarketEvents": poly,
    }

    script_dir = os.path.dirname(os.path.abspath(__file__))
    project_root = os.path.abspath(os.path.join(script_dir, ".."))
    public_file = os.path.join(project_root, "public", "sentinel_feed.json")

    try:
        with open(public_file, "w", encoding="utf-8") as f:
            json.dump(payload, f, indent=2, ensure_ascii=False)
        print(f"✅ Feed guardado ({data_mode}): {public_file}")
    except Exception as e:
        print(f"⚠️  Error escribiendo JSON: {e}")


def main():
    shift_info = get_current_shift_info()
    funding, funding_source = fetch_binance_funding_rates()
    poly, poly_source = fetch_polymarket_events()
    sync_to_public_json(shift_info["shift"], funding, funding_source, poly, poly_source)


if __name__ == "__main__":
    main()
