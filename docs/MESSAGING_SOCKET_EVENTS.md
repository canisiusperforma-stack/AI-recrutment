# Messagerie temps réel — événements Socket.IO

Connexion : `Socket.IO` sur `SOCKET_BASE_URL` (défaut `http://localhost:8000`), path `/socket.io`.
Authentification : cookie httpOnly `access_token` envoyé automatiquement (`withCredentials: true`) ou `auth: { token }`.

## Événements client -> serveur

| Événement | Payload | Réponse / effet |
|---|---|---|
| `conversation:join` | `{ conversation_id }` | rejoint la room `conversation:{id}` après vérification participant |
| `message:send` | `{ conversation_id, body, reply_to_id?, attachment_document_ids? }` | ack `{ ok, message }`, émet `message:new` |
| `message:typing` | `{ conversation_id, is_typing }` | diffuse `message:typing` aux autres participants |
| `message:read` | `{ conversation_id }` | marque comme lus, diffuse `message:read` |
| `message:edit` | `{ message_id, body }` | ack + diffuse `message:updated` |
| `message:delete` | `{ message_id }` | ack + diffuse `message:updated` (soft delete) |
| `message:react` | `{ message_id, emoji }` | ack + diffuse `message:updated` |
| `call:initiate` | `{ conversation_id, type: "AUDIO"|"VIDEO" }` | crée l'appel, émet `call:incoming` au destinataire |
| `call:accept` | `{ conversation_id, call_id }` | émet `call:accepted` |
| `call:reject` | `{ conversation_id, call_id }` | émet `call:rejected`, statut MISSED/REJECTED |
| `call:sdp-offer` | `{ conversation_id, call_id, sdp }` | relaie `call:sdp-offer` |
| `call:sdp-answer` | `{ conversation_id, call_id, sdp }` | relaie `call:sdp-answer` |
| `call:ice-candidate` | `{ conversation_id, call_id, candidate }` | relaie `call:ice-candidate` |
| `call:end` | `{ conversation_id, call_id, missed? }` | émet `call:ended`, persiste durée/statut |

## Événements serveur -> client

- `presence:update` `{ user_id, online }`
- `message:new` `MessageOut`
- `message:updated` `MessageOut`
- `message:typing` `{ conversation_id, user_id, is_typing }`
- `message:read` `{ conversation_id, user_id }`
- `notification:new` `{ type: "NEW_MESSAGE", conversation_id, message }`
- `call:incoming` / `call:accepted` / `call:rejected` / `call:sdp-offer` / `call:sdp-answer` / `call:ice-candidate` / `call:ended`

## REST complémentaire

- `POST /api/v1/conversations/` créer/récupérer une conversation privée
- `GET /api/v1/conversations/` lister mes conversations
- `GET /api/v1/conversations/users/search?q=...` rechercher un utilisateur (candidat↔candidat interdit)
- `GET /api/v1/conversations/{id}/messages?page=&page_size=` historique paginé
- `POST /api/v1/conversations/{id}/read` marquer comme lu
- `POST|PATCH|DELETE /api/v1/messages/*` envoi/édition/suppression/réactions REST
- `GET /api/v1/calls/` historique d'appels

## Sécurité

- Auth socket obligatoire (JWT access token).
- Vérification participant à chaque join/envoi/lecture/signalisation.
- Un candidat ne peut pas créer de conversation avec un autre candidat.
- Les pièces jointes référencent des documents privés existants appartenant à l'expéditeur.

## WebRTC

STUN configuré (`stun:stun.l.google.com:19302`). Pour la prod/réseaux stricts, ajouter TURN via configuration (`RTCConfiguration.iceServers`) côté frontend et variables d'env. Socket.IO est utilisé uniquement pour la signalisation (SDP/ICE), le média passe en peer-to-peer WebRTC.
