# 홈 첫 화면 "대표 사례" 자동 추천용 사진 점수 계산 (빌드 때 실행, build_mp.mjs가 결과를 사용)
# 2026-12-15 검증: 사례 31건, 사람 평가(2명)와 비교해 고른 조합 = 특징점 매칭 + 후 사진 선명도 + 글 속 파손 단어
#   - inl  : 전·후 첫 사진의 SIFT 특징점 매칭 수(RANSAC 통과) → 같은 장소를 찍었는지
#   - sharp: 후 사진 선명도(라플라시안 분산) → 흐린 사진 거르기
#   - dmg  : 제목+문제 설명에 나온 파손 단어 수 → 실제로 망가진 걸 고친 현장인지
# 이미 계산한 사례는 지난번 사이트의 hero-score.json에서 재사용(사진이 바뀌면 다시 계산). 비밀 키 없음, 공개 사진만 읽음.
import json, os, sys, urllib.request
import cv2, numpy as np

SRC = os.path.dirname(os.path.abspath(__file__))
SITE = 'https://zipsurilee.com/'
DMG = ['파손', '부서', '무너', '고장', '녹슨', '녹이', '부식', '누수', '휘어', '없다', '찢', '막혀', '막힌', '위험', '깨진', '깨져', '찌그', '썩', '곰팡', '얼룩', '훼손']
V = 1  # 계산 방식이 바뀌면 올려서 캐시 무효화


def load_cases():
    txt = open(os.path.join(SRC, 'db/cases.js'), encoding='utf-8').read()
    key = 'window.ZD.cases = '
    i = txt.index(key) + len(key)
    return json.JSONDecoder().raw_decode(txt[i:])[0]


def get(url, timeout=20):
    req = urllib.request.Request(url, headers={'User-Agent': 'zipsurilee-build'})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def img(url):
    a = np.frombuffer(get(url), np.uint8)
    im = cv2.imdecode(a, cv2.IMREAD_COLOR)
    if im is None:
        raise ValueError('decode failed')
    h, w = im.shape[:2]
    s = 640 / max(h, w)
    return cv2.resize(im, (int(w * s), int(h * s)))


sift = cv2.SIFT_create(1500)


def photo_feats(bu, au):
    b, a = img(bu), img(au)
    gb, ga = cv2.cvtColor(b, cv2.COLOR_BGR2GRAY), cv2.cvtColor(a, cv2.COLOR_BGR2GRAY)
    kb, db = sift.detectAndCompute(gb, None)
    ka, da = sift.detectAndCompute(ga, None)
    inl = 0
    if db is not None and da is not None and len(kb) > 8 and len(ka) > 8:
        m = cv2.BFMatcher().knnMatch(db, da, k=2)
        g = [x[0] for x in m if len(x) == 2 and x[0].distance < 0.75 * x[1].distance]
        if len(g) >= 8:
            P = np.float32([kb[x.queryIdx].pt for x in g])
            Q = np.float32([ka[x.trainIdx].pt for x in g])
            _, mask = cv2.findHomography(P, Q, cv2.RANSAC, 8.0)
            inl = int(mask.sum()) if mask is not None else 0
    return inl, float(cv2.Laplacian(ga, cv2.CV_64F).var())


def main():
    cases = load_cases()
    try:
        old = json.loads(get(SITE + 'hero-score.json'))
        old = old.get('cases', {}) if old.get('v') == V else {}
    except Exception as e:
        print('hero-score: no previous cache:', e)
        old = {}
    out, new, fail = {}, 0, 0
    for k in cases:
        ph = k.get('photos') or {}
        bu, au = (ph.get('before') or [None])[0], (ph.get('after') or [None])[0]
        if not bu or not au:
            continue
        dmg = sum((str(k.get('title', '')) + ' ' + str(k.get('problem', ''))).count(w) for w in DMG)
        o = old.get(str(k['id']))
        if o and o.get('b') == bu and o.get('a') == au:
            out[str(k['id'])] = {**o, 'dmg': dmg}
            continue
        try:
            inl, sharp = photo_feats(bu, au)
            out[str(k['id'])] = {'b': bu, 'a': au, 'inl': inl, 'sharp': round(sharp, 1), 'dmg': dmg}
            new += 1
        except Exception as e:
            fail += 1
            print('hero-score: case', k['id'], 'failed:', e)
    json.dump({'v': V, 'cases': out}, open(os.path.join(SRC, 'hero-score.json'), 'w'), ensure_ascii=False)
    print(f'hero-score: {len(out)} cases ({new} new, {len(out) - new} cached, {fail} failed)')


if __name__ == '__main__':
    main()
