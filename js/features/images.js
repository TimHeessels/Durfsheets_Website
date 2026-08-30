// Character image hosting for DurfSheets (Imgur).
//
// Uploads a character portrait to Imgur and records the returned link and its
// delete hash on the character, so the image can be removed again later. Nothing
// here touches the rest of the app: it is called from the image buttons and
// from party/character deletion.
import { NegativeAlert } from '../lib/helpers.js?v=20';
import { ref, get, set, remove, update } from '../core/firebase.js?v=20';
import { fb, session, character } from '../core/state.js?v=20';
import { IMGUR_CLIENT_ID } from '../core/config.js?v=20';

export async function UploadImageToImgur(file, callback) {
    if (!file) {
        alert(i18next.t('popups.select_file_confirm'));
        return;
    }
    if (file.size > 3 * 1024 * 1024) {
        alert(i18next.t('popups.select_file_size_error'));
        return;
    }

    // --- Resize image to 512x512 ---
    async function resizeImageTo512(file) {
        const img = await createImageBitmap(file);
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        const size = 512;
        canvas.width = canvas.height = size;
        ctx.drawImage(img, 0, 0, size, size);
        return await new Promise((resolve) => canvas.toBlob(resolve, "image/png", 1.0));
    }

    // --- Create transparent circular token with border ---
    async function makeCircularVersion(file, borderColor = "#000", borderWidth = 8) {
        const img = await createImageBitmap(file);
        const size = 512;
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        canvas.width = canvas.height = size;

        // Transparent background (already default)
        ctx.clearRect(0, 0, size, size);

        // Draw circular clipped image
        ctx.save();
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, size / 2 - borderWidth / 2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();

        ctx.drawImage(img, 0, 0, size, size);
        ctx.restore();

        // Border on top
        ctx.lineWidth = borderWidth;
        ctx.strokeStyle = borderColor;
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, size / 2 - borderWidth / 2, 0, Math.PI * 2);
        ctx.stroke();

        return await new Promise((resolve) => canvas.toBlob(resolve, "image/png", 1.0));
    }

    // --- Upload blob to Imgur ---
    async function uploadBlobToImgur(blob) {
        const formData = new FormData();
        formData.append("image", blob);

        const res = await fetch("https://api.imgur.com/3/image", {
            method: "POST",
            headers: {
                Authorization: `Client-ID ${IMGUR_CLIENT_ID}`
            },
            body: formData
        });

        const data = await res.json();
        if (!data.success) return null;

        const { link, deletehash } = data.data;
        return { url: link, deletehash, timestamp: Date.now() };
    }

    try {
        // --- Process images ---
        const squareBlob = await resizeImageTo512(file);
        const tokenBlob = await makeCircularVersion(squareBlob, "#222", 6);

        // --- Upload both ---
        const squareInfo = await uploadBlobToImgur(squareBlob);
        const tokenInfo = await uploadBlobToImgur(tokenBlob);

        const returnInfo = {
            square: squareInfo,
            token: tokenInfo
        };

        callback(returnInfo);
    } catch (err) {
        console.error("Upload failed:", err);
        callback(null);
    }
}

export async function DeleteCurrentCharacterImage() {
    if (character.selectedCharacter == -1)
        return;

    await get(ref(fb.db, 'Parties/' + session.currentPartyID + '/CharactersBasic/' + character.selectedCharacter + "/CharacterImageLink/square")).then(async (snapshot) => {
        if (snapshot.exists()) {
            var deletehash = snapshot.val()['deletehash'];
            if (deletehash != null) {
                const res = await fetch(`https://api.imgur.com/3/image/${deletehash}`, {
                    method: 'DELETE',
                    headers: {
                        Authorization: `Client-ID ${IMGUR_CLIENT_ID}`
                    }
                });

                if (res.ok) {
                    alert(i18next.t('popups.upload_image_deleted'));
                }
            }
        }
    });
    await get(ref(fb.db, 'Parties/' + session.currentPartyID + '/CharactersBasic/' + character.selectedCharacter + "/CharacterImageLink/token")).then(async (snapshot) => {
        if (snapshot.exists()) {
            var deletehash = snapshot.val()['deletehash'];
            if (deletehash != null) {
                const res = await fetch(`https://api.imgur.com/3/image/${deletehash}`, {
                    method: 'DELETE',
                    headers: {
                        Authorization: `Client-ID ${IMGUR_CLIENT_ID}`
                    }
                });

                if (res.ok) {
                    alert(i18next.t('popups.upload_image_deleted'));
                }
            }
        }
    });
}

export async function DeleteAllCharacterImages() {
    //TODO: Delete all images of this character
    console.log("Delete all images of this character");
}

export async function DeletePartyFolder() {
    //TODO: Delete all images of all characters on the server
    console.log("Delete all images of all characters on the server");
}

//TOOLKIT STUFF
//===================================================================================================
//===================================================================================================

//TAKE DAMAGE
//===================================================================================================
document.getElementById('toolkitDamageAmount').addEventListener('input', toolkitDamageAmountChanged);
document.getElementById('ignoreArmorCheckbox').addEventListener('change', toolkitDamageAmountChanged);
document.getElementById('ignoreShieldsCheckbox').addEventListener('change', toolkitDamageAmountChanged);

var currentWoundDamage = 0;
var currentArmorDamage = 0;
