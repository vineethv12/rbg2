#!/bin/bash
set -e

# Install Node dependencies
npm install

# Run MySQL migrations if PHP is available
# (PHP is not present in the Replit dev environment — migrations run on Hostinger)
if command -v php &>/dev/null; then
    php scripts/run-migrations.php
else
    echo "PHP not available in this environment — skipping DB migrations."
    echo "Run migrations manually on Hostinger via: php scripts/run-migrations.php"
fi
