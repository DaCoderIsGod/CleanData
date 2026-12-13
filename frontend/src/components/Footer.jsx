import { Link } from "react-router-dom";
import { footerLinks } from "../config/navLinks";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-brand">
        <span className="footer-name">cleandata</span>
        <span className="footer-copy">© 2026</span>
      </div>
      <nav className="footer-links">
        {footerLinks.map((link) => (
          <Link to={link.to} key={link.to}>
            {link.label}
          </Link>
        ))}
      </nav>
    </footer>
  );
}
