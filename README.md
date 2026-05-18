# True Reviews

A Chrome extension that helps you spot fake reviews and verify that a restaurant is what it claims to be - directly on Google Maps.

## What it does

**Restaurant verification (banner)**
Checks whether the restaurant's name and claimed cuisine actually match the items on their menu. A place calling itself a "Mediterranean Kitchen" but serving only tapas will be flagged.

- ✓ Green — menu matches the claimed cuisine
- ~ Yellow — menu couldn't be verified (no API key)
- ⚠ Red — menu doesn't match the description

**Review authenticity (per-review badges)**
Each review is scored based on heuristic signals:

- Reviewer history (new accounts score lower)
- Whether the review mentions real dishes from the menu
- Photo presence
- Review detail and specificity
- Burst posting patterns (many reviews posted in the same short window)

Scores are shown as X/10 on each review and reviews are reordered from most to least trustworthy.

**Non-restaurant filtering**
The extension stays silent on bars, bakeries, cafés, jazz clubs, and other non-restaurant places — it only activates on restaurant listings.

## Setup

1. Install as an unpacked extension in Chrome (`chrome://extensions` → Developer mode → Load unpacked)
2. Click the extension icon and optionally add a **Google Places API key**

The extension works without an API key using heuristics and cuisine keyword inference. With a key, it fetches the actual menu from Google Places to verify dish mentions in reviews and confirm the cuisine claim.

## Google Places API key

- Enable **Places API (New)** in [Google Cloud Console](https://console.cloud.google.com)
- Create an API key under **APIs & Services → Credentials**
- Google provides $200 free credit per month (~6,000 lookups)

## Better with AI

The review scoring is entirely heuristic-based. Accuracy on borderline reviews (those that don't clearly signal fake or genuine) can be improved by integrating an AI model to analyse review text against menu context. The architecture supports this — `background.js` is where you'd add that call.

## Privacy

No data leaves your browser except:
- Requests to Google Places API (if you provide a key) to fetch menu data for the current place
- Your API key is stored locally in Chrome's sync storage and never sent anywhere else
