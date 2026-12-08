#!/bin/sh
# Déploie le site de référence (https://ai-course.homelci.fr) par SSH sur un serveur nginx.
# Les paramètres propres au serveur sont dans deploy.env (non versionné), voir deploy.env.example.
#
#  1. contrôle de parité FR/EN et de typographie ;
#  2. construction dans un dossier temporaire (tools/build.py : versionnage des assets ?v=, fichiers
#     précompressés .br et .gz servis tels quels par nginx) ;
#  3. bascule atomique du dossier web et rechargement de nginx ;
#  4. si ASSISTANT_DIR est défini : index de l'assistant et service, puis redémarrage du service.
set -e
cd "$(dirname "$0")"
[ -f deploy.env ] || { echo "deploy.env manquant (voir deploy.env.example)"; exit 1; }
. ./deploy.env
: "${DEPLOY_SSH:?}" "${WEB_DIR:?}" "${SITE_HOST:?}"

python3 -I check-i18n.py

STAGE=$(mktemp -d)
AIC=$(mktemp -d)
trap 'rm -rf "$STAGE" "$AIC"' EXIT
VER=$(python3 -I tools/build.py "$STAGE/site" --reference --base-url "https://$SITE_HOST/" --compress)

COPYFILE_DISABLE=1 tar --no-xattrs -C "$STAGE/site" -czf - . \
  | ssh -o BatchMode=yes "$DEPLOY_SSH" "
      set -e
      rm -rf '$WEB_DIR.new' && mkdir -p '$WEB_DIR.new'
      tar -xzf - -C '$WEB_DIR.new'
      chown -R www-data:www-data '$WEB_DIR.new' && chmod -R a+rX,go-w '$WEB_DIR.new'
      rm -rf '$WEB_DIR.old'
      [ -d '$WEB_DIR' ] && mv '$WEB_DIR' '$WEB_DIR.old'
      mv '$WEB_DIR.new' '$WEB_DIR'
      systemctl reload nginx
      curl -s -o /dev/null -w 'Déployé : HTTP %{http_code}\n' -H 'Host: $SITE_HOST' http://127.0.0.1/"
echo "Version des assets : $VER"

# Assistant du parcours : service et index (texte des modules), hors du dossier web
[ -n "$ASSISTANT_DIR" ] || exit 0
python3 -I assistant/build_index.py . "$AIC/index.json"
cp assistant/server.py "$AIC/server.py"
COPYFILE_DISABLE=1 tar --no-xattrs -C "$AIC" -czf - server.py index.json \
  | ssh -o BatchMode=yes "$DEPLOY_SSH" "
      set -e
      tar -xzf - -C '$ASSISTANT_DIR'
      chown root:aicourse '$ASSISTANT_DIR/server.py' '$ASSISTANT_DIR/index.json'
      chmod 640 '$ASSISTANT_DIR/server.py' '$ASSISTANT_DIR/index.json'
      systemctl restart ai-course-assistant
      sleep 1
      curl -s -o /dev/null -w 'Assistant : HTTP %{http_code}\n' -H 'Host: $SITE_HOST' http://127.0.0.1/api/health"
