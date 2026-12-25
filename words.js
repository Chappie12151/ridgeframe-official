/* The words in Mongolian and English. The page itself is written in Mongolian; ?lang=en opens it in English. */
const Words = (() => {
  const T = {
    title: ['Ridgeframe Systems — AI хөгжүүлэлт, IT шийдэл', 'Ridgeframe Systems — AI development, IT solutions'],
    nav: ['Үндсэн цэс', 'Main menu'], n1: ['Үйлчилгээ', 'Services'], n2: ['Бүтээл', 'Work'], n3: ['Төсөл илгээх', 'Send a project'],
    h1: ['Санааг ажилладаг систем болгоно', 'We turn ideas into working systems'],
    sub: ['Төслийн санаа, төлөвлөлтийг тань AI хөгжүүлэлт, IT шийдлээр бодит ажил болгодог баг.', 'A team that makes your project ideas and plans real with AI development and IT solutions.'],
    hint: ['Манай үндсэн систем Alice. Түүнээс асуугаарай.', 'This is Alice, our main system. Ask her something.'],
    q1: ['Та хэн бэ?', 'Who are you?'], q2: ['Юу хийдэг вэ?', 'What do you do?'], q3: ['Яаж эхлэх вэ?', 'How do I start?'],
    hello: ['Сайн байна уу? Намайг Alice гэдэг. Ridgeframe-ийн үндсэн систем.', 'Hello. I’m Alice, the main system of Ridgeframe.'],
    what: ['Бид таны санааг хиймэл оюун, вэб, апп болгож бүтээдэг.', 'We turn your ideas into AI, websites and apps that work.'],
    start: ['Төслийнхөө файлыг илгээгээрэй. Баг маань уншаад, мэйлээр тань хариулна.', 'Send us your project file. Our team will read it and answer you by email.'],
    thanks: ['Баярлалаа, хүлээж авлаа! Удахгүй таны мэйлд хариу очно.', 'Thank you, we’ve got it! You’ll hear back by email soon.'],
    mute: ['Дуу нээгдсэнгүй. Дахин дараарай.', 'The sound did not open. Press again.'],
    s1: ['AI хөгжүүлэлт', 'AI development'], s1t: ['Байнга давтагддаг ажлыг хиймэл оюунд даатгаж, бизнесийн үйл ажиллагааг тань автоматжуулна.', 'We hand the work that repeats every day to artificial intelligence and automate how your business runs.'],
    s2: ['Вэб, апп, систем', 'Web, apps, systems'], s2t: ['Байгууллагын тань хэрэгцээнд нийцсэн IT шийдлийг зохиож, бүтээнэ.', 'We design and build IT solutions that fit what your organisation needs.'],
    s3: ['Төслийн баг', 'Project team'], s3t: ['Төлөвлөлтөөс хэрэгжүүлэлт хүртэл төслийг тань удирдана.', 'We manage your project from planning to delivery.'],
    s4: ['AI контент', 'AI content'], s4t: ['Хиймэл оюунаар бичлэг, сурталчилгаа бүтээнэ. 30 секунд нь дунджаар 20–25$, контентоосоо хамаарна.', 'We make videos and ads with AI. 30 seconds cost $20–25 on average, depending on the content.'],
    w: ['AI-аар бүтээсэн бичлэгүүд', 'Videos we made with AI'],
    f1: ['GoStore чийгшүүлэгч', 'GoStore humidifier'], f1t: ['Барааны сурталчилгаа', 'Product ad'], f2: ['GoStore робот', 'GoStore robot'], f2t: ['Брэндийн анимэйшн', 'Brand animation'],
    f3: ['Шөнийн аялал', 'Night ride'], f3t: ['Богино кино', 'Short film'], f4: ['Оройн хоол', 'Dinner'], f4t: ['Богино кино', 'Short film'], shut: ['Хаах', 'Close'],
    c: ['Төслөө илгээгээрэй', 'Send us your project'], ct: ['Баг маань уншаад, мэйлээр тань хариулна.', 'Our team will read it and answer you by email.'],
    fn: ['Таны нэр', 'Your name'], fm: ['Хариу авах мэйл', 'Your email'], pick: ['Төслийн файлаа сонгох', 'Choose your project file'],
    kinds: ['PDF, Word, Excel, PowerPoint, ZIP. 10 MB хүртэл.', 'PDF, Word, Excel, PowerPoint, ZIP. Up to 10 MB.'], go: ['Төсөл илгээх', 'Send project'],
    eName: ['Нэрээ бичнэ үү.', 'Write your name.'], eMail: ['Хариу авах мэйл хаягаа зөв бичнэ үү.', 'Check your email address.'], eFile: ['Төслийн файлаа сонгоно уу.', 'Choose your project file.'],
    eKind: ['PDF, Word, Excel, PowerPoint, ZIP, зураг эсвэл текст файл сонгоно уу.', 'Choose a PDF, Word, Excel, PowerPoint, ZIP, image or text file.'],
    eBig: ['Файл 10 MB-аас том байна. Жижигрүүлээд дахин сонгоно уу.', 'The file is larger than 10 MB. Make it smaller and choose again.'],
    sending: ['Илгээж байна, түр хүлээнэ үү…', 'Sending, one moment…'], eSend: ['Илгээж чадсангүй. Интернэтээ шалгаад дахин дарна уу.', 'It could not be sent. Check your connection and press again.'],
    test: ['Төсөл бичигчийн шалгалт өгөх үү? Даалгавраа аваад, бичсэн төслөө энд илгээнэ.', 'Taking the project writer’s test? Get the brief (in Mongolian), then send your work here.'], get: ['Даалгавар татах', 'Download the brief'], llc: ['ХХК', 'LLC'],
  };
  let store = null; try { store = localStorage.getItem('rf-lang'); } catch {}
  const asked = new URLSearchParams(location.search).get('lang'); let i = (asked ?? store) === 'en' ? 1 : 0;
  const w = { get lang() { return i ? 'en' : 'mn'; }, t: (k) => T[k]?.[i] ?? '', put: (el, k) => { el.dataset.t = k; el.textContent = w.t(k); } };
  const paint = () => {
    document.documentElement.lang = w.lang; document.title = w.t('title');
    for (const el of document.querySelectorAll('[data-t]')) el.textContent = w.t(el.dataset.t);
    for (const el of document.querySelectorAll('[data-ta]')) { const [a, k] = el.dataset.ta.split(':'); el.setAttribute(a, w.t(k)); }
    const b = document.getElementById('lang'); b.textContent = i ? 'МН' : 'EN'; b.lang = i ? 'mn' : 'en'; b.setAttribute('aria-label', i ? 'Монгол хэл рүү шилжих' : 'Switch to English');
  };
  document.getElementById('lang').addEventListener('click', () => { i = 1 - i; try { localStorage.setItem('rf-lang', w.lang); } catch {} paint(); dispatchEvent(new Event('lang')); });
  if (i) paint(); return w;
})();
