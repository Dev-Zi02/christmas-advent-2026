"""day-00 ~ day-10 의 빈 템플릿을 '곧 공개돼요' 안내로 바꿔요. (day-11 은 건드리지 않아요)"""
import re, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
ES_MONTH_DAY = lambda d: f"{d} de diciembre"
ES_SHORT = lambda d: f"{d} dic"

def lang_box(ko_on):
    a, b = ("true", "false") if ko_on else ("false", "true")
    return f'''    <div class="lang" role="group" aria-label="언어 선택 · Idioma">
      <span class="lang-label" aria-hidden="true">읽을 언어 · Idioma</span>
      <div class="lang-btns">
        <button type="button" data-set-lang="ko" aria-pressed="{a}">한국어</button>
        <button type="button" data-set-lang="es" aria-pressed="{b}">Español</button>
      </div>
    </div>
'''

LETTER = '''  <div class="letter" data-l="ko" lang="ko">
''' + lang_box(True) + '''    <h2>곧 공개돼요</h2>
    <p>이 날의 이야기는 아직 준비 중이에요.</p>
    <p>날짜가 되면 이곳에서 만나요. 조금만 기다려 주세요!</p>
  </div>
  <div class="letter" data-l="es" lang="es">
''' + lang_box(False) + '''    <h2>Próximamente</h2>
    <p>La historia de este día todavía se está preparando.</p>
    <p>Nos vemos aquí cuando llegue la fecha. ¡Espera un poquito!</p>
  </div>
'''

for p in sorted(ROOT.glob("day-*.html")):
    n = int(p.stem.split("-")[1])
    if n == 11:
        continue
    s = p.read_text(encoding="utf-8")
    d = int(re.search(r'<p class="until">12월 (\d+)일</p>', s).group(1))
    ko = f"12월 {d}일"
    s = re.sub(r'<p class="until">.*?</p>',
               f'<p class="until"><span data-l="ko">{ko}</span><span data-l="es">{ES_MONTH_DAY(d)}</span></p>', s, 1)
    s = re.sub(r'<h1>.*?</h1>',
               '<h1><span data-l="ko">곧 공개돼요</span><span data-l="es">Próximamente</span></h1>', s, 1)
    s = re.sub(r'<p class="verse">.*?</p>',
               '<p class="verse"><span data-l="ko">조금만 기다려 주세요. 준비가 끝나면 이곳에서 만나요.</span><span data-l="es">Espera un poquito. Nos vemos aquí muy pronto.</span></p>', s, 1)
    s = re.sub(r'<p class="ref">.*?</p>',
               '<p class="ref"><span data-l="ko">Coming soon</span><span data-l="es">Coming soon</span></p>', s, 1)
    s = re.sub(r'<span class="date">12월 \d+일</span>',
               f'<span class="date"><span data-l="ko">{ko}</span><span data-l="es">{ES_SHORT(d)}</span></span>', s, 1)
    s = re.sub(r'  <div class="letter">.*?\n  </div>\n(?=  <div class="page-end">)', LETTER, s, 1, flags=re.S)
    p.write_text(s, encoding="utf-8", newline="\n")
    print("updated", p.name)
