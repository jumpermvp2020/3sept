import Image from 'next/image'

export function FrontPage() {
  return (
    <div className="art">
      <div className="collage">
        <div className="rays" />
        <div className="flash" />
        <div className="cutout">
          <div className="portrait">
            <Image
              src="/shufutinsky-03-09-2021.webp"
              alt="Михаил Шуфутинский 3 сентября 2021 года"
              width={738}
              height={1024}
              priority
            />
            <i className="laser left" />
            <i className="laser right" />
          </div>
        </div>
        {['first', 'second', 'third'].map((name) => (
          <div key={name} aria-hidden className={`date-slip ${name}`}>
            <b>3</b>сентября
          </div>
        ))}
        <div className="shout" aria-hidden>
          Опять?!
        </div>
      </div>
    </div>
  )
}
