/* The words in Mongolian and English. The page itself is written in Mongolian; ?lang=en opens it in English. */
const Words = (() => {
  const T = {
    title: ["Ridgeframe Systems — AI хөгжүүлэлт, IT шийдэл", "Ridgeframe Systems — AI development, IT solutions"],
    nav: ["Үндсэн цэс", "Main menu"],
    role: ["Ridgeframe багийн гишүүн", "Member of the Ridgeframe team"],
    h1: ["Санааг ажилладаг систем болгоно", "We turn ideas into working systems"],
    sub: ["Төслийн санаа, төлөвлөлтийг тань AI хөгжүүлэлт, IT шийдлээр бодит ажил болгодог баг.", "A team that makes your project ideas and plans real with AI development and IT solutions."],
    wake: ["Дарж дуутай үзээрэй", "Tap for sound"],
    play: ["Дууг асаах", "Play the song"],
    pause: ["Дууг зогсоох", "Pause the song"],
    volume: ["Дууны чанга", "Volume"],
    hint: ["Доош гүйлгээрэй", "Scroll down"],
    ask: ["Та юу хайж байна вэ?", "What are you looking for?"],
    c1: ["Төсөл илгээх", "Send a project"],
    c1s: ["Төслийн материалаа илгээж, хариу авах", "Send your project materials and get a reply"],
    c2: ["AI хөгжүүлэлт", "AI development"],
    c2s: ["Бизнесийн үйл ажиллагааг хиймэл оюунаар автоматжуулах", "Automate business operations with artificial intelligence"],
    c3: ["Төслийн баг", "Project team"],
    c3s: ["Төлөвлөлтөөс хэрэгжүүлэлт хүртэлх удирдлага", "Management from planning to delivery"],
    c4: ["Төслийн шалгалт өгөх", "Take the project test"],
    c4s: ["Даалгавраа авч, төслөө бичээд илгээх", "Get the brief (in Mongolian), write your project, send it in"],
    c5: ["AI контент", "AI content"],
    c5s: ["Хиймэл оюунаар бүтээсэн бичлэг, сурталчилгаа", "Videos and ads made with AI"],
    c6: ["Вэб, апп, систем", "Web, apps, systems"],
    c6s: ["Байгууллагын хэрэгцээнд нийцсэн IT шийдэл", "IT solutions that fit your organisation"],
    c7: ["Багт нэгдэх", "Join the team"],
    c7s: ["Мэргэжилтэн, гүйцэтгэгчийн хамтын ажиллагаа", "Work with us as a specialist or contractor"],
    c8: ["Холбогдох", "Contact"],
    c8s: ["Хөрөнгө оруулалт, түншлэлийн асуудал", "Investment and partnership enquiries"],
    soon: ["Удахгүй нээгдэнэ", "Opening soon"],
    pick: ["Файлаа сонгох", "Choose a file"],
    file: ["Төслийн файл", "Project file"],
    name: ["Таны нэр", "Your name"],
    mail: ["Хариу авах мэйл", "Your email"],
    back: ["Буцах", "Back"],
    done: ["Болсон", "Done"],
    take: ["Татаж авах", "Download"],
    kinds: ["PDF, Word, Excel, PowerPoint, ZIP. 10 MB хүртэл.", "PDF, Word, Excel, PowerPoint, ZIP. Up to 10 MB."],
    demo: ["Туршилт: файл хаашаа ч илгээгдэхгүй.", "Demo: your file is not sent anywhere."],
    eKind: ["PDF, Word, Excel, PowerPoint, ZIP, зураг эсвэл текст файл сонгоно уу.", "Please choose a PDF, Word, Excel, PowerPoint, ZIP, image or text file."],
    eBig: ["Файл 10 MB-аас том байна. Жижигрүүлээд дахин сонгоно уу.", "The file is larger than 10 MB. Please make it smaller and choose again."],
    eFile: ["Эхлээд файлаа сонгоно уу.", "Choose a file first."],
    eName: ["Нэрээ бичнэ үү.", "Write your name."],
    eMail: ["Хариу авах мэйл хаягаа зөв бичнэ үү.", "Check your email address."],
    sending: ["Илгээж байна, түр хүлээнэ үү…", "Sending, one moment…"],
    eSend: ["Илгээж чадсангүй. Интернэтээ шалгаад дахин дарна уу.", "It could not be sent. Check your connection and press again."],
    w: ["Бид юу хийдэг вэ", "What we do"],
    wl: ["Нэг багт төсөл бичдэг, код бичдэг хүмүүс хамт суудаг. Тиймээс санаанаас эхлээд ажиллаж буй бүтээгдэхүүн хүртэл нэг дороос гарна.", "People who write projects and people who write code sit in one team. So everything, from the idea to the working product, comes from one place."],
    w1: ["AI хөгжүүлэлт", "AI development"],
    w1p: ["Хиймэл оюун дээр суурилсан туслах, автоматжуулалт, ухаалаг систем хөгжүүлнэ. Байгаа ажлын урсгалд тань AI-г холбож өгнө.", "We build AI assistants, automation and smart systems, and connect AI to the way you already work."],
    w2: ["IT баг", "IT team"],
    w2p: ["Вэб сайт, апп, платформ, дотоод систем хийж, ашиглалтад оруулсны дараа ч ажиллагааг нь хариуцна.", "We build websites, apps, platforms and internal systems, and keep them running after launch."],
    w3: ["Төсөл, шинэ санаа", "Projects and new ideas"],
    w3p: ["Шинэ санааг төсөл болгон бичиж, тооцоолж, багаараа хэрэгжүүлнэ.", "We write new ideas up as projects, do the calculations, and carry them out as a team."],
    n: ["Дараагийн алхам бол AI дээр суурилсан өөрийн бүтээгдэхүүн", "The next step is our own AI products"],
    np: ["Захиалгат ажлаас гадна бид хиймэл оюунаар ажилладаг бүтээгдэхүүнээ өөрсдөө гаргахаар ажиллаж байна. Эхний бүтээгдэхүүнүүдийг энэ хуудсанд танилцуулна.", "Besides client work, we are working on AI products of our own. The first ones will be presented on this page."],
    k: ["Хамтарч ажиллах уу?", "Shall we work together?"],
    kl: ["Төсөл, систем, AI шийдлийн талаар ярилцъя.", "Let’s talk about projects, systems and AI solutions."],
    films: ["Манай компанийн бичлэгүүд", "Videos our company made"],
    tools: ["Бидний ашигладаг AI загварууд", "AI models we use"],
    price: ["30 секундийн дундаж, контентоос хамаарна", "30-second average, varies with content"],
    f_humid: ["GoStore чийгшүүлэгч", "GoStore humidifier"],
    f_humids: ["Барааны сурталчилгаа", "Product ad"],
    f_robot: ["GoStore робот", "GoStore robot"],
    f_robots: ["Брэндийн анимэйшн", "Brand animation"],
    f_night: ["Шөнийн аялал", "Night ride"],
    f_nights: ["Богино кино", "Short film"],
    f_dinner: ["Оройн хоол", "Dinner"],
    f_dinners: ["Богино кино", "Short film"],
    aimYou: ["Хувь хүнд", "For you"],
    aimYous: ["Өөрийн түүхтэй кино, сошиал", "A film of your story, social media"],
    aimBrand: ["Компани, байгууллагад", "For companies"],
    aimBrands: ["Сурталчилгаа, танилцуулга", "Ads and product videos"],
    ai_seed20: ["Дүрс, дууг хамтад нь гаргадаг. Бид богино кадр, эхний хувилбарыг хурдан туршиж үзэхэд ашигладаг.", "Creates picture and sound together. We use it for short shots and to try out first versions quickly."],
    ai_seed26: ["Бэлэн кадрыг засах, үргэлжлүүлэхдээ сайн. Бид кадрыг уртасгах, эцсийн хувилбарыг гаргахад ашигладаг.", "Good at editing and extending finished shots. We use it to lengthen shots and make the final version."],
    ai_happy: ["Нэг удаад 45 секунд хүртэл тасралтгүй бичлэг гаргадаг. Бид урт, тасралтгүй үзэгдэлд ашигладаг.", "Makes up to 45 seconds of video in one go. We use it for long, unbroken scenes."],
    ai_opus: ["Бичлэгийн цаадах тархи нь. Бид санааг зохиол болгож, кадр бүрийг төлөвлөж, видео загварт өгөх зааврыг бичихэд ашигладаг.", "The brain behind the videos. We use it to turn an idea into a script, plan every shot and write the instructions for the video models."],
    cineFault: ["Бичлэг нээгдсэнгүй. Интернэтээ шалгаад дахин дараарай.", "The video did not open. Check your connection and tap it again."],
    company: ["© 2026 Ridgeframe Systems ХХК", "© 2026 Ridgeframe Systems LLC"],
    cVoice: ["Alice-ийн хоолой:", "Alice’s voice:"],
    v1: ["Санаанаас төрж, кодоор амилсан.", "Born from an idea, brought to life in code."],
    v2: ["Маргаашийг өнөөдөр бүтээдэг багийн маань нэг хэсэг.", "Part of the team that builds tomorrow today."],
    tap: ["Alice-ийн хоолойг сонсох бол дэлгэц дээр дарна уу", "Tap the screen to hear Alice"],
    sheet: ["Төсөл бичигчийн даалгавар", "Project writer’s brief"],
    cSong: ["Дуу:", "Song:"],
  };
  let store = null; try { store = localStorage.getItem('rf-lang'); } catch {}
  const asked = new URLSearchParams(location.search).get('lang'); let i = (asked ?? store) === 'en' ? 1 : 0;
  const w = { get lang() { return i ? 'en' : 'mn'; }, t: (k) => T[k]?.[i] ?? '', put: (el, k) => { el.dataset.t = k; el.textContent = w.t(k); } };
  const paint = () => {
    document.documentElement.lang = w.lang; document.title = w.t('title');
    for (const el of document.querySelectorAll('[data-t]')) el.textContent = w.t(el.dataset.t);
    for (const el of document.querySelectorAll('[data-ta]')) for (const p of el.dataset.ta.split(' ')) { const [a, k] = p.split(':'); el.setAttribute(a, w.t(k)); }
    const b = document.getElementById('lang'); b.textContent = i ? 'Монгол' : 'English'; b.lang = i ? 'mn' : 'en'; b.setAttribute('aria-label', i ? 'Монгол хэл рүү шилжих' : 'Switch to English');
  };
  document.getElementById('lang').addEventListener('click', () => {
    i = 1 - i; try { localStorage.setItem('rf-lang', w.lang); } catch {}
    const u = new URL(location.href); if (u.searchParams.has('lang')) { u.searchParams.set('lang', w.lang); history.replaceState(null, '', u); }
    paint(); dispatchEvent(new Event('lang'));
  });
  if (i) paint(); return w;
})();
