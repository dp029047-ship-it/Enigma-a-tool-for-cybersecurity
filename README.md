# ENIGMA – A Tool for Cybersecurity

ENIGMA is a comprehensive cybersecurity tool designed for secure data transmission. It combines a custom cryptographic algorithm, **3D PytoCrypt**, with **Least Significant Bit (LSB) Image Steganography**.

## 🔐 Core Features

1.  **3D PytoCrypt Algorithm**: A custom encryption method based on the volumetric formulas of 3D geometric shapes.
2.  **Plain Text Encryption**: Converts human-readable text into a series of geometric volumes.
3.  **LSB Steganography**: Hides the encrypted data within the pixels of a carrier image.
4.  **Secure Transmission**: Only the "stego-image" (image containing hidden data) is shared, keeping the existence of the message secret.
5.  **Cipher Extraction**: Recovers the hidden data from the stego-image.
6.  **Decryption Module**: Reverses the 3D PytoCrypt algorithm using a secret key to recover the original message.

## 🛠️ Technical Implementation

### 3D PytoCrypt Algorithm
The algorithm maps each character of the input text to one of five 3D geometric shapes based on its position:
- **Cube**: $V = a^3$
- **Sphere**: $V = \frac{4}{3} \pi r^3$
- **Cylinder**: $V = \pi r^2 h$
- **Cone**: $V = \frac{1}{3} \pi r^2 h$
- **Pyramid**: $V = \frac{1}{3} l w h$

The character code is used as the primary dimension ($a, r, h, l, w$). During decryption, the inverse volumetric formula is applied to recover the original character code.

### LSB Steganography
The encrypted volumes are converted into a binary string. This string is then embedded into the carrier image by replacing the Least Significant Bit (LSB) of the Red, Green, and Blue channels of each pixel. This method ensures that the visual change to the image is imperceptible to the human eye.

## 🚀 Getting Started

1.  **Encrypt**:
    - Enter your secret message.
    - Upload a carrier image (PNG/JPG).
    - Click "Encrypt & Embed".
    - Download the generated stego-image.
2.  **Decrypt**:
    - Upload the stego-image.
    - Enter the secret key.
    - Click "Extract & Decrypt" to see the original message.

## 📂 Project Structure
- `/server.ts`: Express backend handling encryption, decryption, and image processing.
- `/src/App.tsx`: React frontend with a modern, responsive UI.
- `/package.json`: Project dependencies and scripts.

## 📘 Documentation
- **Advantages**: High security through dual-layer protection (encryption + steganography).
- **Limitations**: Carrier image must be large enough to hold the data.
- **Future Scope**: Integration of more complex 3D shapes and AES-256 pre-encryption.

---
*Developed for Academic Purposes - Final Year Project*
