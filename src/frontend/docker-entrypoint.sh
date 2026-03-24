#!/bin/sh
set -eu

cp /usr/share/nginx/html/env.template.js /usr/share/nginx/html/env.js

sed -i "s|__PUBLIC_API_BASE_URL__|${PUBLIC_API_BASE_URL:-}|g" /usr/share/nginx/html/env.js
sed -i "s|__PUBLIC_APPINSIGHTS_CONNECTION_STRING__|${PUBLIC_APPINSIGHTS_CONNECTION_STRING:-}|g" /usr/share/nginx/html/env.js
