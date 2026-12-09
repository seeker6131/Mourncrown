// ชั้นกลางระหว่างเว็บ (Web Bluetooth) กับแอป Android (Capacitor plugin)
import { Capacitor } from '@capacitor/core';
import { BleClient, numberToUUID } from '@capacitor-community/bluetooth-le';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

export const isNative = Capacitor.isNativePlatform();
export const bleSupported = isNative || !!navigator.bluetooth;

const HR_SVC = numberToUUID(0x180d), HR_MEAS = numberToUUID(0x2a37);
const BATT_SVC = numberToUUID(0x180f), BATT_LVL = numberToUUID(0x2a19);

/** เลือกสายรัด แล้วคืนออบเจกต์ที่ open()/close() ได้ */
export async function pickStrap() {
  if (isNative) {
    await BleClient.initialize({ androidNeverForLocation: true });
    if (!(await BleClient.isEnabled())) await BleClient.requestEnable();
    const dev = await BleClient.requestDevice({ services: [HR_SVC], optionalServices: [BATT_SVC] });
    return nativeStrap(dev);
  }
  const dev = await navigator.bluetooth.requestDevice({ filters: [{ services: ['heart_rate'] }], optionalServices: ['battery_service'] });
  return webStrap(dev);
}

function nativeStrap(dev) {
  const id = dev.deviceId;
  return {
    name: dev.name || 'สายรัด',
    async open({ onData, onBattery, onDisconnect }) {
      await BleClient.connect(id, () => onDisconnect());
      await BleClient.startNotifications(id, HR_SVC, HR_MEAS, onData);
      try {
        onBattery(await BleClient.read(id, BATT_SVC, BATT_LVL));
        BleClient.startNotifications(id, BATT_SVC, BATT_LVL, onBattery).catch(() => {});
      } catch { onBattery(null); }
    },
    close: () => BleClient.disconnect(id).catch(() => {}),
  };
}

function webStrap(dev) {
  let handler;
  return {
    name: dev.name || 'สายรัด',
    async open({ onData, onBattery, onDisconnect }) {
      if (handler) dev.removeEventListener('gattserverdisconnected', handler);
      dev.addEventListener('gattserverdisconnected', handler = onDisconnect);
      const server = await dev.gatt.connect();
      const ch = await (await server.getPrimaryService('heart_rate')).getCharacteristic('heart_rate_measurement');
      ch.addEventListener('characteristicvaluechanged', e => onData(e.target.value));
      await ch.startNotifications();
      try {
        const b = await (await server.getPrimaryService('battery_service')).getCharacteristic('battery_level');
        onBattery(await b.readValue());
        b.addEventListener('characteristicvaluechanged', e => onBattery(e.target.value));
        b.startNotifications().catch(() => {});
      } catch { onBattery(null); }
    },
    close: () => dev.gatt.connected && dev.gatt.disconnect(),
  };
}

export function speak(text) {
  if (isNative) { TextToSpeech.stop().catch(() => {}); TextToSpeech.speak({ text, lang: 'th-TH', rate: 1.05 }).catch(() => {}); return; }
  if (!('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(text); u.lang = 'th-TH'; u.rate = 1.05;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}

export async function saveFile(name, text, mime = 'text/csv') {
  if (isNative) {
    const r = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: name, url: r.uri });
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: mime }));
  a.download = name; a.click();
}

let wake = null;
export async function keepAwake() {
  if (isNative) return; // แอป Android เปิด FLAG_KEEP_SCREEN_ON ไว้แล้ว
  try { if ('wakeLock' in navigator) wake = await navigator.wakeLock.request('screen'); } catch {}
}

export const vibrate = p => navigator.vibrate?.(p);
