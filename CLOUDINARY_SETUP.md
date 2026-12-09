# Cloudinary image uploads

This version uploads user-selected problem photographs directly from the browser to Cloudinary. Firestore stores the returned HTTPS `secure_url` and Cloudinary `public_id` in the existing problem document.

## Configuration already applied

`cloudinary-config.js` contains the Cloud Name and unsigned upload preset supplied for this project:

- Cloud Name: `zyuowyin`
- Upload preset: `community_uploads`

These identifiers are public client-side configuration. Never put a Cloudinary API Secret in this repository.

## Before deploying

In Cloudinary, open Settings → Upload → Upload Presets → `community_uploads` and verify:

1. Signing Mode is **Unsigned**.
2. Set allowed formats to `jpg,png,webp` if that setting is available.
3. Save the preset.

The website also checks the selected file's browser MIME type and enforces a 5 MB limit. Client-side checks can be bypassed, so the preset should enforce formats as well.

## How it works

1. A user selects a JPG, PNG or WebP image (maximum 5 MB).
2. The browser shows a local preview.
3. When the report is submitted, the image is posted to Cloudinary's unsigned image-upload endpoint.
4. The returned `secure_url` and `public_id` are saved with the problem in Firestore.
5. Other devices load the same Cloudinary image URL from Firestore.

If no photo is selected, the existing category stock image is used. Firebase Authentication, Firestore collections, Firebase configuration and Firestore rules do not need changes for this integration.

## Prototype security note

An unsigned preset name is visible in the browser and anyone who knows it can attempt uploads. This approach is acceptable for a controlled academic demonstration, not a public production deployment. For production, use a trusted backend to issue signed uploads, enforce authorization and quotas, moderate content, and provide a deletion workflow. Monitor Cloudinary usage.
