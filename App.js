import React, { useEffect, useState } from "react";
import {
  SafeAreaView, View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, ActivityIndicator, Alert, Linking, KeyboardAvoidingView, Platform
} from "react-native";
import * as Speech from "expo-speech";
import * as SecureStore from "expo-secure-store";
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent
} from "expo-speech-recognition";

const MODEL = "gemini-2.5-flash";

export default function App() {
  const [apiKey, setApiKey] = useState("");
  const [keyInput, setKeyInput] = useState("");
  const [language, setLanguage] = useState("ta-IN");
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([
    { role: "assistant", text: "வணக்கம்! நான் JARVIS. என்ன உதவி வேண்டும்?" }
  ]);

  useEffect(() => {
    SecureStore.getItemAsync("gemini_api_key").then(k => {
      if (k) { setApiKey(k); setKeyInput(k); }
    });
  }, []);

  useSpeechRecognitionEvent("start", () => setListening(true));
  useSpeechRecognitionEvent("end", () => setListening(false));
  useSpeechRecognitionEvent("error", (e) => {
    setListening(false);
    Alert.alert("Voice error", e.message || e.error || "Speech recognition failed");
  });
  useSpeechRecognitionEvent("result", (e) => {
    const transcript = e.results?.[0]?.transcript || "";
    if (e.isFinal && transcript) {
      setQuestion(transcript);
      handleAsk(transcript);
    }
  });

  async function saveKey() {
    const k = keyInput.trim();
    if (!k) return Alert.alert("API key required", "Enter your Gemini API key.");
    await SecureStore.setItemAsync("gemini_api_key", k);
    setApiKey(k);
    Alert.alert("Saved", "Gemini API key saved securely on this phone.");
  }

  async function startListening() {
    if (!apiKey) return Alert.alert("Set up JARVIS", "Enter and save your Gemini API key first.");
    try {
      const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) return Alert.alert("Permission needed", "Allow microphone and speech recognition.");
      ExpoSpeechRecognitionModule.start({
        lang: language,
        interimResults: false,
        continuous: false,
        maxAlternatives: 1
      });
    } catch (e) {
      Alert.alert("Microphone error", String(e.message || e));
    }
  }

  async function handleAsk(raw) {
    const prompt = (raw || question).trim();
    if (!prompt || busy) return;
    if (!apiKey) return Alert.alert("API key required", "Save your Gemini API key first.");
    setQuestion("");
    setMessages(prev => [...prev, { role: "user", text: prompt }]);
    setBusy(true);
    try {
      // Simple device commands. Android may ask which app to use.
      const p = prompt.toLowerCase();
      if (p.includes("open youtube") || p.includes("யூடியூப்")) {
        await Linking.openURL("https://www.youtube.com");
        const answer = "Opening YouTube.";
        setMessages(prev => [...prev, { role: "assistant", text: answer }]);
        Speech.speak(answer, { language });
        setBusy(false); return;
      }
      if (p.includes("open google") || p.includes("கூகுள்")) {
        await Linking.openURL("https://www.google.com");
        const answer = "Opening Google.";
        setMessages(prev => [...prev, { role: "assistant", text: answer }]);
        Speech.speak(answer, { language });
        setBusy(false); return;
      }

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: "You are JARVIS, a helpful, friendly Android voice assistant. Reply concisely. If the user writes in Tamil, reply in natural Tamil. If English, reply in English. Do not claim to control the phone unless the app actually performed the action." }]
            },
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.7, maxOutputTokens: 700 }
          })
        }
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message || `Gemini request failed (${response.status})`);
      const answer = data.candidates?.[0]?.content?.parts?.map(x => x.text || "").join("").trim()
        || "Sorry, I couldn't create a reply.";
      setMessages(prev => [...prev, { role: "assistant", text: answer }]);
      Speech.speak(answer, { language, rate: 0.95 });
    } catch (e) {
      const msg = `Error: ${e.message || e}`;
      setMessages(prev => [...prev, { role: "assistant", text: msg }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.header}>
          <Text style={styles.kicker}>PERSONAL AI ASSISTANT</Text>
          <Text style={styles.title}>J.A.R.V.I.S</Text>
          <Text style={styles.subtitle}>VOICE • INTELLIGENCE • ANDROID</Text>
          <View style={styles.status}><View style={[styles.dot, { backgroundColor: listening ? "#ff4c6a" : "#42e6b5" }]} /><Text style={styles.statusText}>{listening ? "LISTENING..." : busy ? "THINKING..." : "SYSTEM ONLINE"}</Text></View>
        </View>

        <View style={styles.setup}>
          <Text style={styles.section}>GEMINI API KEY</Text>
          <TextInput
            value={keyInput} onChangeText={setKeyInput}
            placeholder="Paste your Gemini API key" placeholderTextColor="#71809a"
            secureTextEntry style={styles.keyInput} autoCapitalize="none"
          />
          <TouchableOpacity style={styles.saveBtn} onPress={saveKey}><Text style={styles.saveText}>{apiKey ? "UPDATE KEY" : "SAVE KEY"}</Text></TouchableOpacity>
          <View style={styles.langRow}>
            <Text style={styles.section}>VOICE LANGUAGE</Text>
            <TouchableOpacity onPress={() => setLanguage("ta-IN")} style={[styles.langBtn, language === "ta-IN" && styles.langActive]}><Text style={styles.langText}>தமிழ்</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setLanguage("en-US")} style={[styles.langBtn, language === "en-US" && styles.langActive]}><Text style={styles.langText}>EN</Text></TouchableOpacity>
          </View>
        </View>

        <ScrollView style={styles.chat} contentContainerStyle={{ paddingBottom: 18 }}>
          {messages.map((m, i) => (
            <View key={i} style={[styles.bubble, m.role === "user" ? styles.userBubble : styles.aiBubble]}>
              <Text style={styles.role}>{m.role === "user" ? "YOU" : "JARVIS"}</Text>
              <Text style={styles.message}>{m.text}</Text>
            </View>
          ))}
          {busy && <ActivityIndicator color="#51d9ff" style={{ margin: 14 }} />}
        </ScrollView>

        <View style={styles.composer}>
          <TextInput
            value={question} onChangeText={setQuestion}
            placeholder="Ask JARVIS anything..." placeholderTextColor="#71809a"
            style={styles.input} onSubmitEditing={() => handleAsk()} returnKeyType="send"
          />
          <TouchableOpacity style={styles.send} onPress={() => handleAsk()} disabled={busy}><Text style={styles.sendText}>➤</Text></TouchableOpacity>
        </View>
        <TouchableOpacity style={[styles.mic, listening && styles.micOn]} onPress={listening ? () => ExpoSpeechRecognitionModule.stop() : startListening}>
          <Text style={styles.micIcon}>{listening ? "■" : "🎙"}</Text>
          <Text style={styles.micLabel}>{listening ? "STOP LISTENING" : "TAP TO TALK"}</Text>
        </TouchableOpacity>
        <Text style={styles.footer}>JARVIS • Requires internet for Gemini AI</Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#070b16" },
  container: { flex: 1, paddingHorizontal: 18 },
  header: { alignItems: "center", paddingTop: 16, paddingBottom: 12 },
  kicker: { color: "#4d9db8", letterSpacing: 3, fontSize: 10, fontWeight: "700" },
  title: { color: "#eaf8ff", fontSize: 34, fontWeight: "900", letterSpacing: 7, marginTop: 5 },
  subtitle: { color: "#63839b", fontSize: 9, letterSpacing: 2, marginTop: 3 },
  status: { flexDirection: "row", alignItems: "center", marginTop: 10, gap: 7 },
  dot: { width: 7, height: 7, borderRadius: 5 },
  statusText: { color: "#75e6d0", fontSize: 10, letterSpacing: 2, fontWeight: "700" },
  setup: { backgroundColor: "#101a2b", borderColor: "#203b56", borderWidth: 1, borderRadius: 14, padding: 12, marginBottom: 10 },
  section: { color: "#79a9c4", fontSize: 10, letterSpacing: 1.5, fontWeight: "800" },
  keyInput: { color: "white", backgroundColor: "#09111f", borderRadius: 8, padding: 10, marginTop: 8, borderWidth: 1, borderColor: "#263b52" },
  saveBtn: { alignSelf: "flex-end", paddingVertical: 7, paddingHorizontal: 13, marginTop: 7, backgroundColor: "#12435a", borderRadius: 7 },
  saveText: { color: "#83eaff", fontSize: 10, fontWeight: "900", letterSpacing: 1 },
  langRow: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 10 },
  langBtn: { borderWidth: 1, borderColor: "#34506a", paddingHorizontal: 12, paddingVertical: 5, borderRadius: 7 },
  langActive: { backgroundColor: "#15506a", borderColor: "#5adfff" },
  langText: { color: "#d7efff", fontSize: 11 },
  chat: { flex: 1 },
  bubble: { borderRadius: 12, padding: 11, marginVertical: 5, maxWidth: "92%" },
  userBubble: { alignSelf: "flex-end", backgroundColor: "#123b53", borderBottomRightRadius: 3 },
  aiBubble: { alignSelf: "flex-start", backgroundColor: "#121d30", borderColor: "#233c56", borderWidth: 1, borderBottomLeftRadius: 3 },
  role: { color: "#61cce9", fontSize: 9, letterSpacing: 1.5, fontWeight: "900", marginBottom: 5 },
  message: { color: "#e8f3fc", fontSize: 14, lineHeight: 21 },
  composer: { flexDirection: "row", gap: 8, marginTop: 6 },
  input: { flex: 1, color: "white", backgroundColor: "#111c2d", borderRadius: 10, paddingHorizontal: 13, paddingVertical: 11, borderWidth: 1, borderColor: "#2b4560" },
  send: { width: 46, borderRadius: 10, backgroundColor: "#14506a", alignItems: "center", justifyContent: "center" },
  sendText: { color: "#8eeaff", fontSize: 22 },
  mic: { marginTop: 10, height: 52, borderRadius: 14, backgroundColor: "#123d55", borderWidth: 1, borderColor: "#3c9bbd", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  micOn: { backgroundColor: "#5b1d35", borderColor: "#ff557d" },
  micIcon: { color: "white", fontSize: 18 },
  micLabel: { color: "white", fontWeight: "900", letterSpacing: 2, fontSize: 11 },
  footer: { color: "#52677f", fontSize: 9, textAlign: "center", paddingVertical: 8, letterSpacing: 1 }
});