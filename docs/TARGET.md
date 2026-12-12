# Target

A private travel almanac: every country's greatest adventures, when to go, what they cost and what to see.

## Who can see it

- Only people the owner approved. Everyone signs in with Google; a first sign-in files an access request.
- Admins (the emails in Firestore `config/access.adminEmails`) approve, revoke and reject requests, and can
  pre-approve an email address before that person ever signs in.
- The content is protected on the server (Firestore security rules), not by hiding it in the page: someone who
  edits the page's JavaScript still can't read any of it without an approved account. See
  [FIREBASE.md](FIREBASE.md).

## What it shows

Two tabs over the same filters (search, month, region, cost tier, do-not-travel advisories, trip types):

- **The adventure year**: every ideal season of every country on a January–December timeline, under the month it
  opens, most extraordinary first. Each trip shows the adventure, the money-can-buy version, the months, min /
  standard / luxury prices, the wildlife, and the country's other seasons.
- **Every place, ranked**: the countries from most to least extraordinary (wow score). Each row has a 12-month
  strip where every season has its own colour, a key of its seasons, and a swipeable row of attractions with
  photos; each attraction's dot says which season it belongs to. Tapping a season puts its attractions first and
  greys out the rest. Tapping the row opens its trips, prices and wildlife.

## Requirements

- Works on desktop and phone; month header sticky and aligned with the strips.
- Photos are free-licensed (Wikimedia Commons) and credited (author, license, link).
- Prices are per person, in US dollars, excluding the international flight unless the trip needs extra flights.
- Advisory flags follow the U.S. State Department's Level 4 list (dated in the page).
