package ru.shahmatnydvor.game;

import android.app.Activity;

/** Сборка без рекламы: места в игре есть, показывать нечего. С рекламой берётся ads/Ads.java. */
final class Ads {
  Ads(Activity a, Runnable closed) { }
  boolean ready() { return false; }
  void load(String unit) { }
  void show() { }
}
