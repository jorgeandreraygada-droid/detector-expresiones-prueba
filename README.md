# Detector de expresiones faciales

Aplicación web estática que usa la cámara del navegador para estimar expresiones faciales: sonrisa, sorpresa, tristeza, enfado, miedo, desgusto y neutral.

## Uso local

Sirve la carpeta con cualquier servidor estático. Por ejemplo:

```bash
python3 -m http.server 8000
```

Abre `http://localhost:8000`, pulsa **Activar cámara** y concede el permiso cuando el navegador lo solicite.

La cámara requiere HTTPS o localhost. Para publicarla, puedes activarla en GitHub Pages desde la rama correspondiente.

## Funcionamiento

- Carga `face-api.js` y los modelos desde jsDelivr.
- Detecta un rostro y calcula las probabilidades de cada expresión.
- Procesa la imagen localmente; no graba ni envía el vídeo a un servidor.
- Necesita conexión a internet la primera vez para descargar la librería y los modelos.

Los resultados son orientativos y no constituyen un diagnóstico.
