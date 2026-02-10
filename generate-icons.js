/**
 * Skrypt generujący ikony PNG z SVG
 * Uruchom: node generate-icons.js
 * Wymaga: npm install sharp
 */

const fs = require('fs');
const path = require('path');

async function generateIcons() {
    let sharp;
    
    try {
        sharp = require('sharp');
    } catch (e) {
        console.log('Instalowanie sharp...');
        const { execSync } = require('child_process');
        execSync('npm install sharp', { stdio: 'inherit' });
        sharp = require('sharp');
    }
    
    const sizes = [72, 96, 128, 144, 152, 192, 384, 512];
    const svgPath = path.join(__dirname, 'icons', 'icon.svg');
    const iconsDir = path.join(__dirname, 'icons');
    
    if (!fs.existsSync(svgPath)) {
        console.error('Błąd: icons/icon.svg nie istnieje');
        process.exit(1);
    }
    
    console.log('Generowanie ikon PNG...\n');
    
    for (const size of sizes) {
        const outputPath = path.join(iconsDir, `icon-${size}x${size}.png`);
        
        try {
            await sharp(svgPath)
                .resize(size, size)
                .png()
                .toFile(outputPath);
            
            console.log(`✓ icon-${size}x${size}.png`);
        } catch (error) {
            console.error(`✗ icon-${size}x${size}.png - ${error.message}`);
        }
    }
    
    console.log('\nGotowe!');
}

generateIcons().catch(console.error);
