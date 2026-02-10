# ToDo List PWA

Progresywna aplikacja webowa (PWA) do zarządzania zadaniami, napisana w czystym JavaScript.

![Widok aplikacji](https://img.shields.io/badge/Version-1.0.0-blue) ![PWA Ready](https://img.shields.io/badge/PWA-Ready-green) ![Offline](https://img.shields.io/badge/Offline-Supported-orange)

## 📋 Spis treści

- [Funkcjonalności](#-funkcjonalności)
- [Technologie](#️-technologie)
- [Uruchomienie](#-uruchomienie)
- [Struktura projektu](#-struktura-projektu)
- [PWA i Service Worker](#-pwa-i-service-worker)
- [Natywne funkcje urządzenia](#-natywne-funkcje-urządzenia)
- [Strategia buforowania](#-strategia-buforowania)
- [Widoki aplikacji](#-widoki-aplikacji)

## ✨ Funkcjonalności

### Zarządzanie zadaniami
- ➕ Dodawanie nowych zadań
- ✅ Oznaczanie zadań jako wykonane/niewykonane
- 🗑️ Usuwanie pojedynczych zadań
- 🧹 Usuwanie wszystkich ukończonych zadań
- 🔍 Filtrowanie (wszystkie/aktywne/ukończone)
- 📊 Sortowanie (nieukończone najpierw)
- 📅 Data utworzenia przy każdym zadaniu

### Progressive Web App
- 📱 Możliwość instalacji na urządzeniu
- 📴 Pełna obsługa trybu offline
- 🔄 Automatyczna synchronizacja
- 💾 Dane przechowywane w localStorage

### Funkcje natywne
- 🔔 Powiadomienia push (Notifications API)
- 📳 Wibracje (Vibration API)
- 📤 Udostępnianie (Web Share API)

## 🛠️ Technologie

| Technologia | Opis |
|-------------|------|
| HTML5 | Semantyczna struktura |
| CSS3 | Responsywne style, animacje, CSS Variables |
| JavaScript (ES6+) | Logika aplikacji, bez frameworków |
| Service Worker | Obsługa offline, cache |
| Web APIs | Notifications, Vibration, Share, Storage |

## 🚀 Uruchomienie

### Wymagania
- Nowoczesna przeglądarka (Chrome, Firefox, Edge, Safari)
- Dla instalacji PWA: połączenie HTTPS lub localhost

### Lokalne uruchomienie

1. **Sklonuj repozytorium**
   ```bash
   git clone <repo-url>
   cd todo-list
   ```

2. **Uruchom lokalny serwer**
   
   Opcja A - Python:
   ```bash
   python -m http.server 8000
   ```
   
   Opcja B - Node.js:
   ```bash
   npx serve
   ```
   
   Opcja C - VS Code Live Server:
   - Zainstaluj rozszerzenie "Live Server"
   - Kliknij "Go Live"

3. **Otwórz w przeglądarce**
   ```
   http://localhost:8000
   ```

### Generowanie ikon PNG (opcjonalnie)
```bash
node generate-icons.js
```
Wymaga Node.js. Automatycznie zainstaluje `sharp` jeśli brakuje.

## 📁 Struktura projektu

```
todo-list/
├── index.html          # Główny plik HTML
├── styles.css          # Style CSS
├── app.js              # Logika aplikacji JavaScript
├── sw.js               # Service Worker
├── manifest.json       # Manifest PWA
├── generate-icons.js   # Skrypt generujący ikony
├── README.md           # Dokumentacja
└── icons/
    ├── icon.svg        # Ikona źródłowa SVG
    ├── icon-192x192.png
    └── icon-512x512.png
```

## 📱 PWA i Service Worker

### Instalacja aplikacji

Aplikacja spełnia kryteria PWA i może być zainstalowana:

1. **Desktop (Chrome/Edge)**: Kliknij ikonę instalacji w pasku adresu
2. **Android**: Banner instalacji lub Menu → "Dodaj do ekranu głównego"
3. **iOS**: Safari → Udostępnij → "Dodaj do ekranu początkowego"

### Manifest (`manifest.json`)

Plik manifestu definiuje:
- Nazwę i opis aplikacji
- Ikony w różnych rozmiarach
- Kolor motywu (`#f59e0b`)
- Tryb wyświetlania (standalone)
- Skróty do funkcji

## 📴 Natywne funkcje urządzenia

### 1. Notifications API
**Cel**: Powiadamianie użytkownika o ważnych zdarzeniach

**Implementacja**:
```javascript
// Żądanie uprawnień
const permission = await Notification.requestPermission();

// Wysyłanie powiadomienia (przez Service Worker)
await registration.showNotification('Tytuł', {
    body: 'Treść powiadomienia',
    icon: 'icons/icon-192x192.png',
    vibrate: [200, 100, 200]
});
```

**Kiedy używane**:
- Dodanie pierwszego zadania
- Ukończenie wszystkich zadań
- Testowe powiadomienie z ustawień

### 2. Vibration API
**Cel**: Feedback haptyczny przy akcjach użytkownika

**Implementacja**:
```javascript
// Różne wzorce wibracji
const patterns = {
    short: [50],           // Krótka wibracja
    success: [50, 50, 100], // Sukces
    delete: [100, 50, 100]  // Usunięcie
};

navigator.vibrate(patterns.success);
```

**Kiedy używane**:
- Dodawanie zadania
- Oznaczanie jako wykonane
- Usuwanie zadania
- Nawigacja między widokami

### 3. Web Share API
**Cel**: Natywne udostępnianie treści

**Implementacja**:
```javascript
await navigator.share({
    title: 'Tytuł',
    text: 'Treść do udostępnienia',
    url: window.location.origin
});
```

**Kiedy używane**:
- Udostępnianie statystyk zadań

## 💾 Strategia buforowania

Service Worker implementuje 3 strategie:

| Strategia | Zasoby | Opis |
|-----------|--------|------|
| **Cache First** | HTML, CSS, JS, ikony | Najpierw cache, sieć jako fallback |
| **Stale While Revalidate** | Fonty Google | Zwraca z cache, aktualizuje w tle |
| **Network First** | Inne zasoby | Najpierw sieć, cache jako fallback |

### Prekeszowanie
Przy instalacji SW automatycznie zapisuje:
- `index.html`
- `styles.css`
- `app.js`
- `manifest.json`
- Ikony

### Obsługa offline
- Wskaźnik "Tryb offline" przy braku połączenia
- Pełna funkcjonalność zarządzania zadaniami
- Dane zapisywane lokalnie w localStorage

## 🖥️ Widoki aplikacji

### 1. Zadania (Tasks)
Główny widok z listą zadań:
- Formularz dodawania
- Filtry (wszystkie/aktywne/ukończone)
- Lista zadań z checkboxami
- Licznik zadań
- Przycisk usuwania ukończonych

### 2. Statystyki (Stats)
Podsumowanie aktywności:
- Karty z liczbami (wszystkie, ukończone, aktywne, %)
- Pasek postępu
- Lista ostatnich zadań
- Przycisk udostępniania

### 3. Ustawienia (Settings)
Konfiguracja aplikacji:
- Toggle powiadomień
- Toggle wibracji
- Test powiadomienia
- Eksport/import danych (JSON)
- Usuwanie wszystkich danych
- Informacje o wersji i statusie

## 📊 Wydajność

Aplikacja jest zoptymalizowana pod kątem wydajności:

- **Brak zewnętrznych bibliotek** - czysty JavaScript
- **Event delegation** - minimalna liczba listenerów
- **DocumentFragment** - batch updates DOM
- **CSS animations** - animacje na GPU
- **Lazy rendering** - renderowanie tylko widocznego widoku
- **Prekeszowanie** - szybkie ładowanie offline

### Testowanie wydajności
```bash
# W Chrome DevTools
1. Otwórz DevTools (F12)
2. Zakładka Lighthouse
3. Uruchom audyt PWA
```

## 🔒 Bezpieczeństwo

- Brak użycia `innerHTML` (ochrona przed XSS)
- Walidacja danych z localStorage
- Sanityzacja importowanych plików
- HTTPS wymagany dla Service Worker

## 📝 Licencja

MIT License - możesz używać, modyfikować i dystrybuować.

---

**Autor**: Projekt edukacyjny PWA  
**Wersja**: 1.0.0
