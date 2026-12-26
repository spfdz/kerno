# Security policy

Kerno stores everything on the user's device and can encrypt it with a password (AES-256-GCM, key derived with PBKDF2). Security reports are taken seriously.

## Reporting a vulnerability

Please **do not open a public issue**. Instead, use GitHub's private reporting:

1. Go to the **Security** tab of this repository.
2. Click **Report a vulnerability**.
3. Describe the problem and how to reproduce it.

You will get a reply as soon as possible. Once the issue is fixed, you will be credited in the release notes if you wish.

## Scope

- Encryption, lock screen, notes with a password and encrypted backups.
- Anything that could send note content off the device.
- Script injection through note content, imported files or pasted text.
