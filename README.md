# AI Lecture Support

A full-stack study app that lets users upload lecture PDFs, view them as a real slide deck, get AI-generated summaries and review questions, and chat with an AI about the document's content.

## Features

* Secure JWT authentication with per-user data isolation
* PDF upload with automatic text extraction
* Real PDF-page slide viewer (prev/next, thumbnails, keyboard navigation)
* AI-generated summary, key points, and 10 review questions
* AI chat grounded in the uploaded document's content
* Private cloud storage with short-lived signed URLs (no public file links)

## Tech Stack

### Frontend

* React
* Plain CSS (custom design system)
* Axios

### Backend

* Node.js + Express
* PostgreSQL
* JWT Authentication
* bcrypt

### Other

* Anthropic Claude API
* AWS S3
* Poppler (PDF → image rendering)

## Installation

### Clone the repository

```
git clone <https://github.com/baovylee/ai-lecture-summarize>
```

### Backend

```
cd backend
npm install
cp .env.example .env
npm run migrate
npm run dev
```

### Frontend

```
cd frontend
npm install
npm start
```

## Project Structure

```
ai-lecture-support/
├── backend/
│   ├── src/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── middleware/
│   │   └── db/
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   └── api/
│   └── public/
└── README.md
```

## Deployment

* Backend & Frontend: Render
* Database: PostgreSQL
* File storage: AWS S3

## Author

Bao Vy Le
