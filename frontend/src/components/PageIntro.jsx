export default function PageIntro({ title, children }) {
  return (
    <section className="page-intro">
      <h1 className="page-title">{title}</h1>
      <p className="page-text">{children}</p>
    </section>
  );
}
