package ru.shahmatnydvor.game;

/** Какой файл из приложения отдать на какой адрес. Адрес выдуманный, в сеть уходят только запросы к серверу оплаты. */
final class Pages {
  static final String HOST = "appassets.androidplatform.net", START = "https://" + HOST + "/index.html";

  /** Путь внутри assets или null, если такого быть не должно */
  static String asset(String scheme, String host, String path) {
    if (!"https".equals(scheme) || !HOST.equals(host) || path == null || path.contains("..") || path.contains("//")) return null;
    return "www" + ("/".equals(path) || path.isEmpty() ? "/index.html" : path);
  }

  /** Сервер оплаты: только по https и только тот, что записан при сборке */
  static boolean shop(String scheme, String host, int port, String pay) { return pay != null && !pay.isEmpty() && "https".equals(scheme) && pay.equals(host) && (port == -1 || port == 443); }

  static String mime(String path) {
    String e = path.substring(path.lastIndexOf('.') + 1);
    if (e.equals("html")) return "text/html";
    if (e.equals("js")) return "text/javascript";
    if (e.equals("css")) return "text/css";
    if (e.equals("wasm")) return "application/wasm";
    if (e.equals("woff2")) return "font/woff2";
    if (e.equals("mp3")) return "audio/mpeg";
    if (e.equals("txt")) return "text/plain";
    return "application/octet-stream";
  }

  static String charset(String mime) { return mime.startsWith("text/") ? "utf-8" : null; }

  /** Старше этого встроенный браузер телефона не умеет того, на чём нарисована игра */
  static final int NEED = 105;

  static int major(String version) {
    if (version == null) return 0;
    int dot = version.indexOf('.');
    try { return Integer.parseInt(dot < 0 ? version : version.substring(0, dot)); } catch (NumberFormatException e) { return 0; }
  }
}
