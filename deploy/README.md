# Deployment (cPanel / FTP)

This directory contains the public front controllers for the shared-hosting
layout. It is used by `scripts/deploy_ftp.py` and documented in
`docs/DEPLOYMENT.md`.

Final layout on the server (document root of the subdomain):

```
/                     Next.js static export (out/)
/.htaccess            from deploy/root.htaccess
/api/index.php        from deploy/api/index.php
/api/.htaccess        from deploy/api/.htaccess
/setup.php            temporary; delete after migrations
/_backend/            backend source, .env, storage (denied by .htaccess)
```

No secrets live in this directory. The production `.env` is uploaded
separately from an untracked local file and removed from the public path.
