import PageIntro from "../components/PageIntro";

export default function Contact() {
  function copyEmailToClipboard() {
    navigator.clipboard.writeText("eshyboy5@gmail.com");
  }
  return <PageIntro title="Contact">
    Questions about ClearSheet? We'd love to hear from you.
    <div className="email-contact">
      <p>Email us at <a href="mailto:eshyboy5@gmail.com">eshyboy5@gmail.com</a></p>
      <button className="btn btn-outline" onClick={copyEmailToClipboard}>
        Copy Email
      </button>
    </div>
  </PageIntro>;
}
