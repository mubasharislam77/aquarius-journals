export type GuideSection = { id: string; title: string; icon: string; summary: string; items: { q: string; a: string }[] };

export const GUIDE: GuideSection[] = [
  {
    id: "start",
    title: "Getting started",
    icon: "Rocket",
    summary: "Set up a journal once, then every article inherits its defaults.",
    items: [
      { q: "Create your first journal", a: "Use New journal. Type an ISSN and press Look up to fill the title, publisher and homepage from Crossref, OpenAlex and DOAJ. Pick a galley template and an accent colour; you can change both later under the journal's Settings tab." },
      { q: "Add an article", a: "Open the journal and choose New article. Each article walks through twelve steps, grouped into Start, Article and Publish. The left rail shows what is done and how ready the article is." },
      { q: "Light and dark mode", a: "Use the moon or sun button in the top bar (or the menu on phones). Your choice is remembered on this device; until you choose, Aquarius follows your system setting." },
    ],
  },
  {
    id: "import",
    title: "Importing manuscripts",
    icon: "FileUp",
    summary: "Word, PDF, Markdown and plain text become structured blocks.",
    items: [
      { q: "Which files work best?", a: "Word (.docx) keeps the most: styles, images, tables, equations (Office Math) and footnotes. PDF import rebuilds paragraphs, headings, simple tables and footnotes from the layout; equations in PDFs are marked for re-typing. Markdown and plain text are also accepted." },
      { q: "Import notes", a: "After import, the Review step lists anything that needs a look: skipped legacy objects, equations to re-type, running headers removed and tables that were rebuilt." },
      { q: "Re-importing", a: "Importing again replaces the body. Declarations you already filled in are kept; only empty ones are filled from the new file." },
    ],
  },
  {
    id: "review",
    title: "Reviewing structure",
    icon: "ListTree",
    summary: "Confirm what each block is before it is applied to the article.",
    items: [
      { q: "Change a block's role", a: "Select one or more blocks and press a role key (t title, a author, f affiliation, b abstract, k keywords, h heading, p paragraph, r reference, e equation, d declaration, x ignore). Shift-click selects a range." },
      { q: "Search and audit", a: "Use the search box to jump to text. The side panel shows what will be applied and can download a CSV audit of every block and its role." },
    ],
  },
  {
    id: "write",
    title: "Editing the manuscript",
    icon: "BookOpenText",
    summary: "A structured editor with equations, footnotes, figures and tables.",
    items: [
      { q: "Slash menu", a: "Type / at the start of an empty paragraph to insert a heading, list, table, figure, display equation or quote." },
      { q: "Equations", a: "Write LaTeX in the equation dialog and see a live preview. Inline equations sit in the text; display equations are numbered automatically. Everything is converted to MathML on the server for JATS." },
      { q: "Footnotes", a: "Place the caret and use the footnote button. Footnotes renumber themselves as you move text and appear in the panel beside the editor." },
      { q: "Autosave", a: "Changes save automatically a moment after you stop typing. The status beside the title shows when the last save happened." },
    ],
  },
  {
    id: "metadata",
    title: "Details, authors and references",
    icon: "Users",
    summary: "Everything Crossref, indexers and readers need.",
    items: [
      { q: "Authors and CRediT", a: "Add ORCID iDs, affiliations and CRediT roles for each author, and mark the corresponding author. Drag to reorder." },
      { q: "References", a: "Paste references in any common style. Aquarius splits them into parts and can look up DOIs on Crossref for free. Unmatched references stay as written." },
      { q: "Declarations", a: "Funding, conflicts of interest, data availability, ethics, consent, contributions and AI-use statements each have their own field and are written to the right JATS elements." },
    ],
  },
  {
    id: "files",
    title: "Supplementary files",
    icon: "Paperclip",
    summary: "Datasets, appendices and media that travel with the article.",
    items: [
      { q: "Upload limits", a: "Up to 50 files per article, 25 MB each. Executable files are refused. Give each file a label and caption; they appear in the galley, the JATS XML and the ZIP package." },
    ],
  },
  {
    id: "publish",
    title: "Checks, XML and export",
    icon: "ClipboardCheck",
    summary: "Validate against JATS 1.3 and export every format you need.",
    items: [
      { q: "Quality checks", a: "Checks cover required metadata, references, images, equations, footnotes and a full JATS 1.3 (MathML 3) schema validation. Each problem links to the step that fixes it." },
      { q: "XML workspace", a: "View the generated JATS with line numbers, validate it, and jump to errors. You can switch to hand-edited XML for special cases; regenerate at any time to go back." },
      { q: "Export formats", a: "JATS XML, an HTML galley, a print-ready PDF view, a Word (.docx) file and a ZIP package with XML, HTML, figures, supplementary files and a manifest — ready to upload to OJS." },
    ],
  },
  {
    id: "issues",
    title: "Issues",
    icon: "Layers",
    summary: "Build a table of contents, paginate and publish together.",
    items: [
      { q: "Build an issue", a: "Create an issue from the journal's Issues tab, add articles, and drag to order them. Page ranges are estimated from article length; adjust any start page by hand." },
      { q: "Apply and publish", a: "Apply shows a before-and-after preview of every volume, issue and page change before writing it. Publishing marks the articles as published. Print gives you a cover, contents and every galley in one document." },
    ],
  },
  {
    id: "data",
    title: "Backups and your data",
    icon: "DatabaseBackup",
    summary: "Your journal is yours to take with you.",
    items: [
      { q: "Download a backup", a: "In journal Settings, download a single JSON backup with every article, figure and supplementary file." },
      { q: "Restore", a: "Restoring adds the backup's articles to the journal as new copies. Existing articles are never overwritten." },
    ],
  },
];
