import { CameraView, useCameraPermissions } from "expo-camera";
import { useRef, useState } from "react";
import { Modal, View } from "react-native";
import { t } from "./runtime";
import { queueCode } from "./queue.ts";
import { Screen, Button, Note } from "./ui";

export function Scanner({ onCode }: { onCode: (code: string) => void }) {
  const [permission, ask] = useCameraPermissions();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const read = useRef(false);

  async function scan() {
    setError("");
    try {
      if (!permission?.granted && !(await ask()).granted) return setError(t.mobile.camera);
      read.current = false;
      setOpen(true);
    } catch {
      setError(t.mobile.cameraError);
    }
  }

  return (
    <>
      <Button label={t.mobile.scan} onPress={scan} quiet />
      {!open && !!error && <Note error>{error}</Note>}
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <Screen>
          <View style={{ aspectRatio: 1, borderRadius: 20, overflow: "hidden" }}>
            {open && (
              <CameraView
                style={{ flex: 1 }}
                barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
                onMountError={() => {
                  setError(t.mobile.cameraError);
                  setOpen(false);
                }}
                onBarcodeScanned={({ data }) => {
                  if (read.current) return;
                  const code = queueCode(data);
                  if (!code) return setError(t.mobile.invalid);
                  read.current = true;
                  setOpen(false);
                  setError("");
                  onCode(code);
                }}
              />
            )}
          </View>
          <Note error={!!error}>{error || t.mobile.scan}</Note>
          <Button
            label={t.mobile.back}
            onPress={() => {
              setOpen(false);
              setError("");
            }}
          />
        </Screen>
      </Modal>
    </>
  );
}
