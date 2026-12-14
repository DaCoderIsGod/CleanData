import { Link, useNavigate } from "react-router-dom";
import { navLinks } from "../config/navLinks";

export default function Header() {
  const navigate = useNavigate();

  return (
    <header className="site-header">
      <Link className="brand" to="/">
        <div className="brand-mark">C</div>
        <span className="brand-name">ClearSheet</span>
      </Link>
      <nav className="header-nav">
        {navLinks.map((link) => (
          <Link className="nav-link" to={link.to} key={link.to}>
            {link.label}
          </Link>
        ))}
        <button
          className="btn btn-outline"
          type="button"
          onClick={() => navigate("/cleaning")}
        >
          Try Sample CSV
        </button>
      </nav>
    </header>
  );
}
