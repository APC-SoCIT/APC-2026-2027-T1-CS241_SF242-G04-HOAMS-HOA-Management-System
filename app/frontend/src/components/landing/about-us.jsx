import { ABOUT_CARDS } from "../../data/landing-content.js";

export default function AboutUs() {
  return (
    <section id="about" className="scroll-mt-20 bg-white overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B69A00]">
            About the Community
          </p>

          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#1A1A2E] sm:text-4xl ">
            Get to Know Us
          </h2>

          <p className="mt-4 text-sm leading-7 text-gray-600 sm:text-base ">
            Magallanes Village is a community built around shared spaces,
            neighborhood relationships, and responsible community management.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 border-t border-gray-200 sm:grid-cols-2 lg:grid-cols-3">
          {ABOUT_CARDS.map((card) => (
            <article
              key={card.title}
              className="group relative rounded-lg border-b border-gray-200 px-1 py-8 transition-all duration-300 ease-out hover:-translate-y-1 hover:border-transparent hover:bg-gray-50/80 hover:shadow-md sm:px-6 sm:py-10 lg:border-b-0 lg:border-r lg:last:border-r-0"
            >
              <div className="h-1 w-10 bg-[#B69A00] transition-all duration-300 group-hover:w-16 group-hover:bg-[#1A1A2E]" />

              <h3 className="mt-6 text-xl font-bold text-[#1A1A2E] transition-colors duration-300 group-hover:text-[#B69A00]">
                {card.title}
              </h3>

              <p className="mt-3 text-sm leading-6 text-gray-600 transition-colors duration-300 group-hover:text-gray-900">
                {card.text}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
