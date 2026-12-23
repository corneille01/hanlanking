export function CrownBalance({ balance }) {
  return (
    <div className="card p-[var(--s5)]">
      <p className="text-[0.9rem] text-[var(--gris)]">Solde de Couronnes</p>
      <p className="font-titre text-[2.6rem] font-extrabold leading-none">
        <i className="fa-solid fa-crown mr-[var(--s3)] text-[var(--gari)]" aria-hidden="true" />
        {balance}
      </p>
      <p className="aide mt-[var(--s2)]">
        Une Couronne par 500 FCFA réglés, créditée quand la commande est livrée ou remise.
      </p>
    </div>
  );
}