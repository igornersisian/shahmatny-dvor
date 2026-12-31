package ru.shahmatnydvor.game;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;

/** Прогресс в одном файле. Сначала пишем рядом, потом подменяем: оборванная запись не портит прежнюю. */
final class Save implements Runnable {
  private final File file, tmp;
  private final Object lock = new Object();
  private String next;
  private boolean busy;

  Save(File dir) { file = new File(dir, "save.json"); tmp = new File(dir, "save.tmp"); }

  /** Что записано. Пусто, если ничего нет. Только что отданное важнее того, что лежит на диске. */
  String load() {
    synchronized (lock) { if (next != null) return next; }
    try {
      FileInputStream in = new FileInputStream(file);
      try {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] b = new byte[16384];
        for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n);
        return out.toString("UTF-8");
      } finally { in.close(); }
    } catch (IOException e) { return ""; }
  }

  /** Возвращается сразу, пишет отдельный поток. Если ходы идут чаще, чем пишется, остаётся последний. */
  void put(String s) {
    synchronized (lock) { next = s; if (busy) return; busy = true; }
    Thread t = new Thread(this, "save"); t.start();
  }

  @Override public void run() {
    for (;;) {
      String s;
      synchronized (lock) { s = next; if (s == null) { busy = false; lock.notifyAll(); return; } }
      try { write(s); } catch (IOException ignored) { }
      synchronized (lock) { if (next == s) next = null; }
    }
  }

  private void write(String s) throws IOException {
    FileOutputStream out = new FileOutputStream(tmp);
    try { out.write(s.getBytes("UTF-8")); out.flush(); out.getFD().sync(); } finally { out.close(); }
    if (!tmp.renameTo(file)) throw new IOException("rename");
  }

  /** Дождаться записи, но не дольше ms: зовётся, когда игру сворачивают. */
  void flush(long ms) {
    long end = System.currentTimeMillis() + ms;
    synchronized (lock) {
      while (busy) { long w = end - System.currentTimeMillis(); if (w <= 0) return; try { lock.wait(w); } catch (InterruptedException e) { return; } }
    }
  }
}
