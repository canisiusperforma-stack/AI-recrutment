# Explication du syst?me de messagerie

Ce document explique comment fonctionne la messagerie de la plateforme (chat + temps r?el + appels audio/vid?o).

## 1) Vue d'ensemble

La messagerie repose sur **2 canaux** :

- **REST (HTTP)** : pour cr?er/lister les conversations, charger l'historique, marquer comme lu, actions CRUD sur messages.
- **Socket.IO (temps r?el)** : pour recevoir les nouveaux messages instantan?ment, indicateur "en train d'?crire", pr?sence en ligne, lecture en temps r?el, et signalisation des appels WebRTC.

En r?sum? :
- Le frontend ouvre une connexion Socket.IO apr?s authentification.
- Les actions "temps r?el" passent par Socket.IO.
- L'API REST sert de base fiable (historique, fallback, pagination).

## 2) Acteurs et r?gles m?tier

- Utilisateurs authentifi?s : **CANDIDATE**, **RH**, **ADMIN**.
- Une conversation est une conversation **priv?e** entre 2 participants.
- R?gle importante : **un candidat ne peut pas d?marrer de conversation avec un autre candidat**.
- On ne peut acc?der qu'aux conversations dont on est participant.

## 3) Mod?le de donn?es

### Conversation (`conversations`)
- `participants` : liste des 2 IDs utilisateurs
- `participant_key` : cl? unique (?vite les doublons de conversation entre les 2 m?mes personnes)
- `type` : `PRIVATE`
- `created_by`
- `last_message_text`, `last_message_at` (pour l'affichage de la liste)
- `created_at`, `updated_at`

### Message (`messages`)
- `conversation_id`
- `sender_id`
- `body` (texte)
- `type` : `TEXT` / `FILE` / `SYSTEM` (ou `DELETED` c?t? sortie quand supprim?)
- `attachments` : pi?ces jointes (r?f?rences de documents)
- `reply_to_id` (r?ponse ? un message)
- `reactions` : `[{ user_id, emoji }]`
- `delivered_to`, `read_by`
- `edited_at`, `deleted_at`
- `created_at`

### Appel (`calls`) (pour audio/vid?o)
- conversation, initiateur, destinataire
- type (`AUDIO` / `VIDEO`)
- statut (`RINGING`, `ACCEPTED`, `REJECTED`, `MISSED`, `ENDED`...)
- horodatage/dur?e

## 4) Flux principal (pas ? pas)

### A. D?marrer une discussion
1. L'utilisateur recherche une personne (`GET /api/v1/conversations/users/search?q=...`).
2. Le frontend appelle `POST /api/v1/conversations/` avec `participant_id`.
3. Le backend :
   - v?rifie que l'utilisateur cible existe,
   - bloque candidat?candidat,
   - cr?e la conversation si elle n'existe pas, sinon renvoie l'existante.
4. La conversation appara?t dans la liste.

### B. Ouvrir une conversation
1. Le frontend charge la liste des conversations (`GET /api/v1/conversations/`).
2. Quand l'utilisateur ouvre une conversation :
   - charge l'historique REST : `GET /api/v1/conversations/{id}/messages?page=&page_size=`
   - rejoint la room Socket.IO : ?v?nement `conversation:join`.

### C. Envoyer un message
Deux possibilit?s :

- **Temps r?el (principal)** : Socket.IO `message:send`
  - payload : `{ conversation_id, body, reply_to_id?, attachment_document_ids? }`
  - le backend valide les permissions, sauvegarde en MongoDB, met ? jour `last_message_*` de la conversation
  - le backend ?met `message:new` ? la room `conversation:{id}`
  - le backend ?met aussi `notification:new` ? l'autre utilisateur (`user:{id}`)

- **REST (fallback/compl?ment)** : `POST /api/v1/messages/{conversation_id}`

### D. R?ception en temps r?el
Le frontend ?coute les ?v?nements Socket.IO :
- `message:new` ? ajoute le message dans l'UI
- `message:updated` ? met ? jour (?dition/suppression/r?action)
- `message:typing` ? affiche "en train d'?crire"
- `message:read` ? met ? jour l'?tat de lecture
- `presence:update` ? en ligne / hors ligne
- `notification:new` ? notification de nouveau message

### E. Lecture / "vu"
- Quand l'utilisateur lit une conversation, le frontend envoie `message:read` (ou REST `POST /conversations/{id}/read`).
- Le backend ajoute l'ID utilisateur dans `read_by` / `delivered_to`.
- Les autres participants re?oivent `message:read`.

### F. Modifier / supprimer / r?agir
- Modifier : `message:edit` (ou REST PATCH) ? seulement l'auteur.
- Supprimer : `message:delete` (ou REST DELETE) ? auteur (ou admin). Suppression "soft delete" (le message est marqu? supprim?).
- R?action emoji : `message:react` (ou REST POST r?action) ? toggle (ajoute/retire).

## 5) Temps r?el (Socket.IO) ? fonctionnement technique

- Connexion Socket.IO : m?me backend que l'API (mont? avec FastAPI), path `/socket.io`.
- Authentification socket obligatoire :
  - le backend lit le cookie httpOnly `access_token` (automatique avec navigateur) ou un token pass? en `auth`.
  - le JWT est v?rifi?; si invalide ? connexion refus?e.
- ? la connexion :
  - le serveur associe le `sid` socket ? l'utilisateur
  - l'utilisateur rejoint sa room personnelle `user:{user_id}`
  - la pr?sence en ligne est mise ? jour (`presence:update`)
- Quand l'utilisateur ouvre une conversation :
  - il rejoint `conversation:{conversation_id}` apr?s v?rification qu'il est participant.

### Rooms utilis?es
- `user:{user_id}` : notifications personnelles / appels entrants / pr?sence cibl?e.
- `conversation:{conversation_id}` : messages et ?v?nements de la conversation.

### Pr?sence en ligne
- Stock?e en m?moire (`_online` : user_id -> set de sockets).
- Un utilisateur est "en ligne" tant qu'au moins un de ses sockets est connect?.
- Limite actuelle : m?moire locale mono-instance (pr?vu pour ?voluer vers Redis adapter).

## 6) Appels audio/vid?o (WebRTC)

Les appels utilisent :
- **Socket.IO** pour la signalisation (?change d'infos de connexion)
- **WebRTC** pour le m?dia (audio/vid?o) en peer-to-peer

Flux simplifi? :
1. `call:initiate` ? backend cr?e l'appel et envoie `call:incoming` au destinataire.
2. Le destinataire accepte (`call:accept`) ou refuse (`call:reject`).
3. Si accept?, les deux clients ?changent :
   - `call:sdp-offer` / `call:sdp-answer` (description de session)
   - `call:ice-candidate` (candidats r?seau ICE)
4. Les navigateurs ?tablissent la connexion WebRTC (m?dia P2P).
5. Fin d'appel : `call:end` ? backend enregistre statut/dur?e.

Notes :
- STUN configur? (Google STUN). Pour certains r?seaux stricts (NAT/pare-feu), un serveur **TURN** sera n?cessaire en production.
- Socket.IO ne transporte pas le flux vid?o/audio, seulement la signalisation.

## 7) Endpoints REST utiles

- `POST /api/v1/conversations/` : cr?er/r?cup?rer une conversation
- `GET /api/v1/conversations/` : lister mes conversations
- `GET /api/v1/conversations/users/search?q=...` : rechercher un utilisateur
- `GET /api/v1/conversations/{id}/messages?page=&page_size=` : historique pagin?
- `POST /api/v1/conversations/{id}/read` : marquer comme lu
- `POST /api/v1/messages/{conversation_id}` : envoyer (REST)
- `PATCH /api/v1/messages/{message_id}` : modifier
- `DELETE /api/v1/messages/{message_id}` : supprimer
- `POST /api/v1/messages/{message_id}/reactions` : r?action emoji
- `GET /api/v1/calls/` : historique d'appels

## 8) ?v?nements Socket.IO (r?sum?)

### Client -> serveur
- `conversation:join`
- `message:send`, `message:typing`, `message:read`, `message:edit`, `message:delete`, `message:react`
- `call:initiate`, `call:accept`, `call:reject`, `call:sdp-offer`, `call:sdp-answer`, `call:ice-candidate`, `call:end`

### Serveur -> client
- `presence:update`
- `message:new`, `message:updated`, `message:typing`, `message:read`
- `notification:new`
- `call:incoming`, `call:accepted`, `call:rejected`, `call:sdp-offer`, `call:sdp-answer`, `call:ice-candidate`, `call:ended`

## 9) S?curit?

- Auth Socket.IO obligatoire (JWT access token).
- V?rification "participant de la conversation" ? chaque action (join, envoi, lecture, signalisation).
- Candidat?candidat interdit pour la cr?ation de conversation.
- Pi?ces jointes : uniquement des documents existants appartenant ? l'exp?diteur.
- Suppression de message : auteur ou admin.
- Les messages supprim?s sont en soft delete (contenu vid? c?t? affichage).

## 10) Fichiers importants (code)

Backend :
- `backend/app/main.py` : montage FastAPI + Socket.IO (`socketio.ASGIApp`)
- `backend/app/modules/messaging/gateway.py` : ?v?nements Socket.IO (auth, pr?sence, messages, appels)
- `backend/app/services/messaging_service.py` : logique m?tier messagerie
- `backend/app/services/call_service.py` : logique m?tier appels
- `backend/app/api/v1/conversations.py` : endpoints REST conversations
- `backend/app/api/v1/messages.py` : endpoints REST messages
- `backend/app/models/conversation.py`, `backend/app/models/message.py`, `backend/app/models/call.py`
- `docs/MESSAGING_SOCKET_EVENTS.md` : r?f?rence des ?v?nements

Frontend :
- `frontend/src/services/socket-client.ts` : client Socket.IO
- `frontend/src/features/messaging/components/chat-workspace.tsx` : UI chat temps r?el + appels
- `frontend/src/features/messaging/services/messaging-service.ts` : appels REST messaging
- `frontend/src/features/messaging/types/index.ts` : types

## 11) Limites actuelles (? conna?tre)

- Pr?sence en ligne en m?moire (OK en mono-instance; pour multi-instance -> Redis adapter Socket.IO).
- WebRTC sans TURN configur? par d?faut (peut ?chouer sur certains r?seaux).
- Les pi?ces jointes de chat r?f?rencent des documents existants (flux simple).
- Pas de chiffrement bout-en-bout (E2E) applicatif : s?curit? bas?e sur auth/permissions/transport.
