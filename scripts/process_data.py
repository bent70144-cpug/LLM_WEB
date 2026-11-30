#!/usr/bin/env python3
"""Process LLM_BENCHMARK_RESEARCH knowledge base into seed JSON files for the website.

Outputs to prisma/seed-data/:
  countries.json    - countries that build LLMs (marker positions for the map)
  models.json       - all profiled models (denormalized, with country codes)
  benchmarks.json   - benchmark registry (with trimmed descriptions)
  results.json      - every validated benchmark result row
  leaderboards.json - every leaderboard row (comparable-configuration rankings)
"""

import csv
import glob
import json
import os
import re

SRC = '/home/z/my-project/upload/extracted/LLM_BENCHMARK_RESEARCH'
OUT = '/home/z/my-project/prisma/seed-data'
os.makedirs(OUT, exist_ok=True)

MISSING = {None, '', 'not_disclosed', 'not_available', 'not_applicable', 'null', 'unknown'}


def clean(value):
    """Normalize missing-value vocabulary; keep real values verbatim."""
    if value is None:
        return None
    if isinstance(value, str) and value.strip().lower() in MISSING:
        return None
    if isinstance(value, str):
        value = value.strip()
        return value if value else None
    return value


# ---------------------------------------------------------------------------
# Developer -> country mapping.
# Countries verified via web research (AI lab headquarters).
# ---------------------------------------------------------------------------
DEVELOPER_COUNTRY = {
    'Alibaba (Qwen team)': 'CN',
    'Google': 'US',
    'DeepSeek': 'CN',
    'OpenAI': 'US',
    'Zhipu AI / Z.ai': 'CN',
    'NVIDIA': 'US',
    'Moonshot AI': 'CN',
    'MiniMax': 'CN',
    'Ai2 (Allen Institute for AI)': 'US',
    'Anthropic': 'US',
    'Mistral': 'FR',
    'Baidu': 'CN',
    'IBM': 'US',
    'Microsoft': 'US',
    'Amazon': 'US',
    'LG AI Research': 'KR',
    'Tencent': 'CN',
    'Meituan': 'CN',
    'StepFun': 'CN',
    'xAI': 'US',
    'Thinking Machines Lab': 'US',
    'Upstage': 'KR',
    'AI21 Labs': 'IL',
    'TII (Technology Innovation Institute)': 'AE',
    'InclusionAI (Ant Group)': 'CN',
    'Xiaomi': 'CN',
    'OpenBMB (Tsinghua/THUNLP + ModelBest)': 'CN',
    'Cohere': 'CA',
    'Naver': 'KR',
    'Shanghai AI Lab (InternLM team)': 'CN',
    'Reka AI': 'US',
    '01.AI': 'CN',
}

COUNTRIES = {
    'US': ('United States', 'United States of America', 39.8, -98.6),
    'CN': ('China', 'China', 35.9, 104.2),
    'FR': ('France', 'France', 46.6, 2.2),
    'CA': ('Canada', 'Canada', 43.7, -79.4),
    'IL': ('Israel', 'Israel', 31.4, 34.9),
    'AE': ('United Arab Emirates', 'United Arab Emirates', 24.0, 54.0),
    'KR': ('South Korea', 'South Korea', 36.5, 127.9),
}


def write_countries():
    rows = []
    for code, (name, map_name, lat, lng) in COUNTRIES.items():
        rows.append({'code': code, 'name': name, 'mapName': map_name, 'lat': lat, 'lng': lng})
    rows.sort(key=lambda c: c['name'])
    with open(f'{OUT}/countries.json', 'w') as f:
        json.dump(rows, f, indent=1)
    print(f'countries.json: {len(rows)}')


def format_arch(arch):
    """Human-readable architecture line, e.g. 'MoE, 671B total, 37B active'."""
    if not isinstance(arch, dict):
        return None
    a_type = clean(arch.get('type'))
    parts = []
    if a_type and a_type != 'not_disclosed':
        label = {'MoE': 'Mixture of Experts', 'dense': 'Dense transformer'}.get(a_type, a_type)
        parts.append(label)
    total = clean(arch.get('total_params'))
    active = clean(arch.get('active_params'))
    if total:
        parts.append(f'{total} total parameters')
    if active:
        parts.append(f'{active} active')
    if parts:
        return ', '.join(parts)
    return None


def write_models():
    with open(f'{SRC}/models/models.json') as f:
        source = json.load(f)['models']

    seen_ids = set()
    rows = []
    for m in source:
        mid = m['model_id']
        if mid in seen_ids:
            continue
        seen_ids.add(mid)

        developer = clean(m.get('developer')) or clean(m.get('parent_organization')) or 'Unknown'
        country = DEVELOPER_COUNTRY.get(developer)
        if country is None:
            raise SystemExit(f'No country mapping for developer: {developer!r} (model {mid})')

        release_date = clean(m.get('release_date'))
        release_year = None
        if release_date:
            match = re.match(r'^(\d{4})', release_date)
            release_year = int(match.group(1)) if match else None

        openness = clean(m.get('openness')) or 'unknown'
        arch = m.get('architecture') if isinstance(m.get('architecture'), dict) else {}
        modalities = m.get('modalities') if isinstance(m.get('modalities'), dict) else {}
        caps = m.get('capabilities') if isinstance(m.get('capabilities'), dict) else {}
        true_caps = sorted(k for k, v in caps.items() if v is True)
        urls = m.get('official_urls') if isinstance(m.get('official_urls'), dict) else {}
        pricing = m.get('pricing') if isinstance(m.get('pricing'), dict) else {}
        speed = m.get('inference_performance') if isinstance(m.get('inference_performance'), dict) else {}

        rows.append({
            'modelId': mid,
            'name': clean(m.get('name')) or mid,
            'family': clean(m.get('family')),
            'developer': developer,
            'releaseDate': release_date,
            'releaseYear': release_year,
            'status': clean(m.get('status')) or 'unknown',
            'openness': openness,
            'openWeights': openness == 'open_weights',
            'license': clean(m.get('license')),
            'contextWindow': m.get('context_window_tokens'),
            'maxOutputTokens': m.get('max_output_tokens'),
            'archType': clean(arch.get('type')),
            'archSummary': format_arch(arch),
            'archParams': clean(arch.get('total_params')),
            'archActive': clean(arch.get('active_params')),
            'archMoeExperts': arch.get('moe_experts'),
            'archNotes': clean(arch.get('notes')),
            'modalitiesIn': ', '.join(modalities.get('input') or []) or None,
            'modalitiesOut': ', '.join(modalities.get('output') or []) or None,
            'capabilities': ', '.join(true_caps) or None,
            'pricingInput': pricing.get('input_usd_per_1m'),
            'pricingOutput': pricing.get('output_usd_per_1m'),
            'pricingCachedInput': pricing.get('cached_input_usd_per_1m'),
            'speedTps': speed.get('median_output_tokens_per_second'),
            'ttftSeconds': speed.get('ttft_seconds'),
            'paperUrl': clean(urls.get('paper')),
            'githubUrl': clean(urls.get('github')),
            'huggingfaceUrl': clean(urls.get('huggingface')),
            'notes': clean(m.get('notes')),
            'countryCode': country,
        })

    rows.sort(key=lambda r: (r['developer'], r['name'].lower()))
    with open(f'{OUT}/models.json', 'w') as f:
        json.dump(rows, f, indent=1)
    print(f'models.json: {len(rows)}')
    missing_country = {r['developer'] for r in rows if not r['countryCode']}
    if missing_country:
        raise SystemExit(f'Models missing country: {missing_country}')


def first_sentences(text, limit=280):
    if not text:
        return None
    text = re.sub(r'\s+', ' ', text).strip()
    if len(text) <= limit:
        return text
    cut = text[:limit]
    # Try to cut at a sentence or word boundary.
    for sep in ['. ', '; ']:
        idx = cut.rfind(sep)
        if idx > limit * 0.5:
            return text[: idx + 1].strip()
    idx = cut.rfind(' ')
    return (text[:idx] + '…') if idx > 0 else cut + '…'


def write_benchmarks():
    with open(f'{SRC}/benchmarks/benchmarks.json') as f:
        registry = json.load(f)['benchmarks']

    # Pull richer descriptions from per-benchmark metadata files.
    descriptions = {}
    for path in glob.glob(f'{SRC}/benchmark_results/*/benchmark_metadata.json'):
        with open(path) as f:
            meta = json.load(f)
        text = clean(meta.get('description')) or clean(meta.get('primary_objective'))
        descriptions[meta['benchmark_id']] = text

    rows = []
    for b in registry:
        bid = b['benchmark_id']
        desc = first_sentences(descriptions.get(bid))
        rows.append({
            'benchmarkId': bid,
            'name': clean(b.get('name')) or bid,
            'category': clean(b.get('category')),
            'subcategory': clean(b.get('subcategory')),
            'evaluationType': clean(b.get('evaluation_type')),
            'status': clean(b.get('status')) or 'unknown',
            'firstPublished': clean(b.get('first_published')),
            'primaryMetric': clean(b.get('primary_metric')),
            'scoreUnit': clean(b.get('score_unit')),
            'higherIsBetter': b.get('higher_is_better', True) is not False,
            'creator': clean(b.get('creator')),
            'paperUrl': clean(b.get('paper_arxiv_url')),
            'githubUrl': clean(b.get('github')),
            'website': clean(b.get('website')),
            'description': desc,
        })

    rows.sort(key=lambda r: r['name'].lower())
    with open(f'{OUT}/benchmarks.json', 'w') as f:
        json.dump(rows, f, indent=1)
    print(f'benchmarks.json: {len(rows)}')


def write_results():
    """Merge every per-benchmark results.json (full fidelity incl. configuration)."""
    rows = []
    seen = set()
    for path in sorted(glob.glob(f'{SRC}/benchmark_results/*/results.json')):
        with open(path) as f:
            records = json.load(f)
        for r in records:
            rid = r.get('result_id')
            if rid in seen:
                continue
            seen.add(rid)
            score = r.get('score')
            try:
                score = float(score) if score is not None else None
            except (TypeError, ValueError):
                score = None
            if score is None:
                continue
            rows.append({
                'benchmarkId': r['benchmark_id'],
                'modelId': r['model_id'],
                'modelName': clean(r.get('model_name')) or r['model_id'],
                'developer': clean(r.get('developer')),
                'metricName': clean(r.get('metric_name')) or 'score',
                'score': score,
                'scoreUnit': clean(r.get('score_unit')),
                'subsetId': clean(r.get('subset_id')),
                'taskId': clean(r.get('task_id')),
                'evalOrg': clean(r.get('evaluation_organization')),
                'evalDate': clean(r.get('evaluation_date')),
                'configuration': clean(r.get('configuration')),
                'sourceUrl': clean(r.get('source_url')),
            })

    with open(f'{OUT}/results.json', 'w') as f:
        json.dump(rows, f, indent=1)
    print(f'results.json: {len(rows)}')


def write_leaderboards():
    rows = []
    for path in sorted(glob.glob(f'{SRC}/benchmark_results/*/leaderboard.csv')):
        bid = os.path.basename(os.path.dirname(path))
        with open(path, newline='', encoding='utf-8') as f:
            for r in csv.DictReader(f):
                try:
                    rank = int(r.get('rank') or 0)
                except ValueError:
                    rank = 0
                try:
                    score = float(r.get('score')) if r.get('score') not in (None, '') else None
                except ValueError:
                    score = None
                if score is None:
                    continue
                rows.append({
                    'benchmarkId': bid,
                    'rank': rank,
                    'modelId': clean(r.get('model_id')),
                    'modelName': clean(r.get('model_name')) or r.get('model_id'),
                    'developer': clean(r.get('developer')),
                    'score': score,
                    'metricName': clean(r.get('metric_name')),
                    'scoreUnit': clean(r.get('score_unit')),
                    'configuration': clean(r.get('configuration')),
                    'evalOrg': clean(r.get('evaluation_organization')),
                    'evalDate': clean(r.get('evaluation_date')),
                    'sourceUrl': clean(r.get('source_url')),
                    'notes': clean(r.get('notes')),
                })

    rows.sort(key=lambda r: (r['benchmarkId'], r['rank']))
    with open(f'{OUT}/leaderboards.json', 'w') as f:
        json.dump(rows, f, indent=1)
    print(f'leaderboards.json: {len(rows)}')


if __name__ == '__main__':
    write_countries()
    write_models()
    write_benchmarks()
    write_results()
    write_leaderboards()
    print('Done.')
