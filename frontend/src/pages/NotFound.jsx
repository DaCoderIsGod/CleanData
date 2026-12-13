import { Link } from "react-router-dom";
import PageIntro from "../components/PageIntro";

export default function NotFound() {
  return (
    <PageIntro title="Page not found">
      That page doesn't exist. <Link to="/">Back to home</Link>
    </PageIntro>
  );
}
