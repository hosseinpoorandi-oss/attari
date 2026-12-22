import { useTranslation } from 'react-i18next';
import bioEn from '../content/bio.en.txt?raw';
import bioFa from '../content/bio.fa.txt?raw';

const HEADERS = {
  fa: 'طراح وب، توسعه‌دهنده وردپرس و فعال حوزه فناوری اطلاعات',
  en: 'Web Designer, WordPress Developer & Information Technology Enthusiast',
};
const HEADING = /^(💻|🚀|🌐|🎨|📚|🧩|🎓|🎯|❤️)/u;

function linkify(line: string) {
  return line.split(/(https:\/\/\S+)/).map((part, i) =>
    part.startsWith('https://')
      ? <a key={i} href={part} target="_blank" rel="noreferrer" dir="ltr" className="text-olive-700 underline">{part}</a>
      : part,
  );
}

export default function About() {
  const { i18n } = useTranslation();
  const lang = i18n.language === 'fa' ? 'fa' : 'en';
  const lines = (lang === 'fa' ? bioFa : bioEn).split(/\r?\n/).filter((l) => l.trim());

  return (
    <article className="glass mx-auto max-w-3xl space-y-3 p-8 leading-8">
      <h1 className="text-2xl font-bold text-olive-800">{HEADERS[lang]}</h1>
      {lines.map((line, i) =>
        HEADING.test(line)
          ? <h2 key={i} className="pt-4 text-lg font-bold text-olive-700">{line}</h2>
          : <p key={i} className={line.startsWith('- ') ? 'ps-4' : ''}>{linkify(line)}</p>,
      )}
    </article>
  );
}
