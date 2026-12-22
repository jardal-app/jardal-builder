# Security

Please report vulnerabilities privately through GitHub's "Report a vulnerability" button on this repository, not in a public issue.

## What generated apps do

- Passwords are hashed with bcrypt; the session is a signed token in an HttpOnly cookie.
- Data endpoints require a session and check a permission. Only administrators manage groups or grant access.
- Queries accept a fixed list of operators and never expose password fields.
- Requests from unknown origins are rejected; failed sign-ins are rate limited.
- Disabled or deleted accounts lose access on their next request.

## Know before going to production

- Uploaded files are public to anyone who has their link (the links are random).
- Any signed-in user can upload files, and can delete a file whose id they know.
- Read access to a module also reveals profile data (not passwords) of the users its records refer to.
- Permission changes apply when the session is refreshed, at the latest after `JWT_TIME`.
- The sign-in limit is kept in memory, per API process.
- Serve over HTTPS and set `COOKIE_SECURE=true`; set `TRUST_PROXY` behind a reverse proxy.
