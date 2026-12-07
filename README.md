# Aquarius · Journal Production

Turns author manuscripts into publication files for university journals: validated JATS 1.3 XML, HTML galleys with Google Scholar tags, and print-ready PDF.

## Run it

1. Create a free MongoDB Atlas cluster (M0) at https://www.mongodb.com/cloud/atlas, add a database user, allow your IP under **Network Access**, and copy the connection string.
2. Create `.env.local`:

   ```bash
   MONGODB_URI="mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/aquarius?retryWrites=true&w=majority"
   SESSION_SECRET="$(openssl rand -base64 32)"
   ```

3. Install and start:

   ```bash
   npm install
   npm run dev        # http://localhost:3000
   ```

A local MongoDB also works: `MONGODB_URI=mongodb://127.0.0.1:27017/aquarius_dev`.

## The production flow

| Step | What happens |
|---|---|
| Import | Upload DOCX, Markdown or TXT (or paste text). Headings, tables, images, lists and inline formatting are kept. |
| Review | Every block gets a role (title, authors, abstract, heading, reference…). Change roles by click or keyboard, then apply. |
| Details | Title, abstract, keywords, DOI (with suggestion from the journal prefix), volume/issue/pages, dates, licence. |
| Authors | Byline order, affiliations, ORCID iD with checksum validation, corresponding author, CRediT role matrix. |
| Manuscript | Document-style block editor with outline, inline formatting and autosave. |
| References | Parsed into structured fields; preview in APA 7, AMA, IEEE or Chicago; bulk paste; duplicate and DOI warnings. |
| Declarations | Conflicts, funding, data availability, ethics, consent, AI disclosure; contribution statement generated from CRediT. |
| Checks | Score plus errors and warnings, each linking to the screen that fixes it (includes XML well-formedness). |
| Preview / Export | Responsive HTML galley, JATS 1.3 XML (validates against the official NLM DTD), print view for PDF. |

Everything autosaves. Every page and API route checks the session and journal membership on the server.

## Project layout

- `src/lib/import/*` — DOCX/Markdown/TXT readers, HTML sanitising, automatic role detection, applying blocks to an article
- `src/lib/references/*` — reference parsing and citation-style formatting
- `src/lib/export/*` — JATS XML and HTML galley generation, citation linking
- `src/lib/checks/run.ts` — quality checks; `src/lib/validators.ts` — ORCID/ISSN/email checks
- `src/lib/dal.ts`, `src/app/actions/*` — data access and server actions (all authorisation lives here)
- `src/app/api/*` — upload, protected images, exports
- `src/components/article/*` — the step-by-step workspace UI

## Checks before committing

```bash
npx tsc --noEmit
npx eslint src
npx next build
```
