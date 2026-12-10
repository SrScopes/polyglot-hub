# Genera audio sintético con las voces de Windows (sin internet) para probar el mecanismo del motor.
# No sustituye a las grabaciones del usuario: solo comprueba que el motor y la lista limitada funcionen.
# Uso: powershell -File scripts/generar-muestras.ps1
Add-Type -AssemblyName System.Speech
$destino = Join-Path $PSScriptRoot '..\muestras'
New-Item -ItemType Directory -Force $destino | Out-Null

# Primera pregunta de en-b1-01. «casi» cambia dos palabras de la respuesta correcta, como un error de pronunciación.
$muestras = @(
  @{ id = 'demo-correcta';  texto = "Of course. I'm a civil engineering student in my final semester, and I'm currently completing my degree." }
  @{ id = 'demo-error';     texto = 'Of course. I have thirty years and I study civil engineering.' }
  @{ id = 'demo-casi';      texto = "Of course. I'm a civil engineering student in my final seminar, and I'm currently completing my diploma." }
  @{ id = 'demo-fuera';     texto = 'I would like a cup of coffee and a sandwich, please.' }
)
$formato = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(16000, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
foreach ($voz in 'Microsoft David Desktop', 'Microsoft Zira Desktop') {
  foreach ($m in $muestras) {
    $s = New-Object System.Speech.Synthesis.SpeechSynthesizer
    $s.SelectVoice($voz)
    $archivo = Join-Path $destino ("{0}-{1}.wav" -f $m.id, ($voz -split ' ')[1].ToLower())
    $s.SetOutputToWaveFile($archivo, $formato)
    $s.Speak($m.texto)
    $s.Dispose()
  }
}
Get-ChildItem $destino -Filter *.wav | Select-Object Name, Length
