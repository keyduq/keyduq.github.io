# keyduq.github.io

Página de enlaces de Keyvin Duque (@keyduq), publicada con GitHub Pages en https://keyduq.github.io/.

- `index.html`: la página (HTML y CSS estático, sin build).
- `assets/links.js`: detecta iOS, Android o desktop y apunta las apps a App Store o Google Play.
- Idioma (ES/EN) y tema (claro/oscuro) se toman del dispositivo; los toggles del header guardan la elección en `localStorage`.
- Temáticas por fecha (`assets/season.js`): carnaval (sábado a martes), Semana Santa (jueves a domingo), Navidad (8 al 25 de diciembre) y año nuevo (1 de enero). Carnaval y Semana Santa se calculan cada año a partir del Domingo de Pascua. Para probar otro día: `?date=01/01/2027` (día/mes/año).
- `.nojekyll`: publica los archivos tal cual, sin pasar por Jekyll.
