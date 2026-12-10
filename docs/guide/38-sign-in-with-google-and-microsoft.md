# 38. Sign-in with Google and Microsoft

Users sign in and sign up with their Google or Microsoft account and can connect the calendars of that account in the same step (feature `socialSignIn`). Accounts with a password can link these accounts and then use both ways.

**For users**

- The sign-in and sign-up pages show **Sign in with Google** and **Sign in with Microsoft** (on the sign-up page **Sign up with …**) below the form, with the checkbox **Connect my calendars too** (on by default, only with `caldavAccounts`). With the checkbox the provider asks for the calendar access in the same consent, and the calendars appear as a connected account under **Settings › Connections**. Without it only name and email address are requested. If the user refuses the calendar access, the sign-in still works and the settings show why the calendars are missing.
- The first sign-in creates the account. It needs no password and no confirmation mail, because the provider has confirmed the email address. Later sign-ins find the account by the provider's account, never by the email address.
- If an account with the same email address already exists, the sign-in is refused with a hint: the user signs in with the password once and links the provider under **Settings › Security**. Nobody can take over an account by using the same address at a provider.
- New accounts need an email address the provider has confirmed: Google sends `email_verified`, Microsoft confirms personal accounts and work accounts with the optional claim `xms_edov`. Otherwise the user signs up with email address and password.
- **Settings › Security › Sign in with Google or Microsoft** lists the linked accounts with the date of the last use, links further ones and removes them. Linking and removing ask for the password. The only way to sign in of an account cannot be removed.
- Accounts without a password set one under **Settings › Security** or with **Forgot password?**. Where the calendar otherwise asks for the password (two-factor sign-in, deleting the account, linked accounts), such accounts need a sign-in with Google or Microsoft in the last 10 minutes; otherwise the page offers **Confirm with Google** or **Confirm with Microsoft**.
- Two-factor sign-in also applies here: after the provider the sign-in page asks for the code.

**For the host**

With `tenant` and the public backend everything is set up. With your own backend, register an app at each provider and give it the same redirect address as for connecting calendars, `{API}/caldav-accounts/oauth/callback`:

- **Google Cloud:** the **Google Calendar API** and the **CalDAV API** turned on, an OAuth client of type *Web application*, scopes `openid`, `email`, `profile` and `https://www.googleapis.com/auth/calendar`.
- **Microsoft Entra:** platform *Web*, account types *Any Entra ID tenant and personal Microsoft accounts*, delegated permissions `openid`, `email`, `profile`, `offline_access` and `Calendars.ReadWrite`. For work accounts add the optional ID token claim `xms_edov` under **Token configuration**.

| Request | Meaning |
| --- | --- |
| `GET /auth/oauth-providers` | Providers that are set up; empty when the feature is off |
| `POST /auth/oauth` | Starts `signIn` (optionally with `calendars`), `link` (with `password`) or `reauth` and returns the provider's page as `url`; rate limited per IP address (`429`) |
| `GET /auth/identities` | Linked accounts of the user |
| `DELETE /auth/identities/{id}` | Removes a link (with `password`) |

The provider returns to the callback, which redirects to the page the sign-in started from with `signIn=signedIn`, `signedUp`, `twoFactor`, `linked`, `reauthenticated` or an error code, and with `caldavOAuth` for the calendars. With `twoFactor` the challenge comes as an HttpOnly cookie, so `POST /auth/login/two-factor` works without `challenge`. Actions for accounts without a password answer `403 reauthRequired` when the last sign-in with the provider is older than 10 minutes. `GET /auth/me` reports `hasPassword`.

The backend uses PKCE, a single-use `state` valid for 10 minutes, a `nonce` and a cookie that binds the sign-in to the browser it started in. Return addresses must belong to an allowed origin. Sign-ins without calendars keep no provider tokens; the backend keeps only the link to the provider account and its email address. Details are in the [REST contract](../../api/openapi.yaml).

The buttons show the official Google and Microsoft logos, embedded as `data:` images; a Content-Security-Policy on your page needs `img-src data:` (see [Embedding](01-embedding.md#content-security-policy)).

Not available in local mode and with `getUserToken`, where the host signs users in. Turn it off with `features: { socialSignIn: false }`; tenants can turn it off for their users in the dashboard.

---

[← Previous](37-host-events.md) · [Contents](../../DEVELOPER_GUIDE.md) · [Next →](39-online-meetings.md)
