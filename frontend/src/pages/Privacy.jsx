import PageIntro from "../components/PageIntro";

export default function Privacy() {
  return (
    <PageIntro title="Privacy">
      Privacy Policy — ClearSheet Last updated: December 2026 Your Spreadsheet
      Data: When you upload a CSV, ClearSheet processes the rows in memory to
      apply your selected cleanup rules and return your downloadable file. We do
      not sell your spreadsheets, share them with third parties, or use your
      uploaded data to train machine learning models. Saved Rules & Recipes: Any
      cleanup rules or recipes you save are stored locally in your browser
      (localStorage). You can clear them anytime from your browser settings.
      Questions: If you have questions about your data, reach out via the
      Contact link in the footer..
    </PageIntro>
  );
}
