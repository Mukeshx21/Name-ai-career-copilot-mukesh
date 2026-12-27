# Career Copilot — Resume Analyzer

A lightweight, browser-based resume analyzer powered by the Gemini API. Get a general resume review or include a job description for tailored match feedback.

## Run locally

Open `index.html` in a modern browser, or serve this folder with any static web server. No build step or package installation is required.

## Use

1. Get a Gemini API key from [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Enter the key in the app. It is kept only in the page and is not saved.
3. Upload a PDF or plain-text resume, or paste resume text. Optionally add a job description.
4. Select **Analyze my resume** to send the provided content to Google Gemini and view the feedback.

The app sends your resume and optional job description to Google Gemini when you submit the form. The app itself does not store the key or resume. Use a key you are comfortable using in a browser, and review Google’s API terms and data policies before submitting sensitive information.