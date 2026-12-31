const STATUSES = [
  {
    icon: "fa-solid fa-circle-info",
    color: "var(--trait)",
    title: "Profil référencé",
    text: "La fiche existe, les informations sont déclarées par le professionnel et datées. Elles n'ont pas encore été contrôlées.",
  },
  {
    icon: "fa-solid fa-circle-check",
    color: "var(--lagune)",
    title: "Profil vérifié",
    text: "Identité, existence de l'activité, adresse et téléphone vérifiés par l'équipe, avec une date et un périmètre. Ce badge ne remplace pas un contrôle sanitaire.",
  },
  {
    icon: "fa-solid fa-triangle-exclamation",
    color: "var(--erreur)",
    title: "Une information erronée ?",
    text: "Chaque fiche permet de signaler une adresse, un horaire ou une fermeture. Le signalement est tracé et traité par un modérateur.",
  },
];

export function StatusLegend() {
  return (
    <section id="statuts" className="u-section border-t border-[var(--filet)]">
      <div className="u-container grid gap-[var(--s6)] md:grid-cols-3">
        {STATUSES.map((item) => (
          <div key={item.title} className="flex flex-col items-center text-center">
            <i
              className={`${item.icon} text-[1.2rem]`}
              style={{ color: item.color }}
              aria-hidden="true"
            />
            <h2 className="mt-[var(--s3)] font-titre text-[1.1rem]">{item.title}</h2>
            <p className="mt-[var(--s2)] text-[0.95rem] text-[var(--gris)]">{item.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}