// Textos de la radio de voz (español e inglés). Se cargan con addStrings al importar el módulo.
// `{key}` es la tecla del PTT tal como la rotula el teclado del jugador (º en español, ` en inglés).

import { addStrings } from '../../i18n.ts'

addStrings('es', {
  'radio.title': 'Radio de voz',
  'radio.enableD': 'Mantén <kbd>{key}</kbd> o el botón de radio del mando (los dos se cambian en Menú › Mandos) para hablar con la sala, como por la radio del autogiro. Al activarla se pide el micrófono.',
  'radio.mic': 'Micrófono',
  'radio.micDefault': 'El del sistema',
  'radio.st.asking': 'Pidiendo permiso para el micrófono…',
  'radio.st.ok': 'Micrófono listo. Solo se oye y se envía mientras mantienes <kbd>{key}</kbd>.',
  'radio.st.denied': 'Sin permiso para el micrófono: solo escuchas. Permítelo en el candado de la barra de direcciones y vuelve a activar la radio.',
  'radio.st.insecure': 'El navegador solo da el micrófono por https o en localhost: aquí solo escuchas.',
  'radio.st.unsupported': 'Este navegador no deja usar el micrófono: solo escuchas.',
  'radio.st.nodevice': 'No hay ningún micrófono conectado: solo escuchas.',
  'radio.st.error': 'No se pudo abrir el micrófono ({err}): solo escuchas.',
  'radio.st.alone': 'Nadie más de la sala tiene la radio encendida todavía.',
  'radio.volume': 'Radio',
  'radio.com': 'COM',
  'radio.weak': 'señal débil',
  'radio.stuck': 'Micro atascado: emisión cortada a los 35 s. Suelta y vuelve a pulsar.',
  'radio.offToast': 'La radio está apagada: actívala en Menú → Multijugador',
  'radio.noMicToast': 'Radio sin micrófono: solo escuchas',
  'radio.badge': 'radio',
  'radio.badgeTitle': 'Tiene la radio encendida',
})

addStrings('en', {
  'radio.title': 'Voice radio',
  'radio.enableD': 'Hold <kbd>{key}</kbd> or the radio button on your controller (both can be changed in Menu › Controls) to talk to the room, like on the gyro’s radio. Turning it on asks for the microphone.',
  'radio.mic': 'Microphone',
  'radio.micDefault': 'System default',
  'radio.st.asking': 'Asking for microphone permission…',
  'radio.st.ok': 'Microphone ready. It is only heard and sent while you hold <kbd>{key}</kbd>.',
  'radio.st.denied': 'Microphone blocked: listen only. Allow it from the padlock in the address bar and turn the radio on again.',
  'radio.st.insecure': 'Browsers only allow the microphone over https or on localhost: listen only here.',
  'radio.st.unsupported': 'This browser does not allow the microphone: listen only.',
  'radio.st.nodevice': 'No microphone connected: listen only.',
  'radio.st.error': 'Could not open the microphone ({err}): listen only.',
  'radio.st.alone': 'Nobody else in the room has the radio on yet.',
  'radio.volume': 'Radio',
  'radio.com': 'COM',
  'radio.weak': 'weak signal',
  'radio.stuck': 'Stuck mic: transmission cut after 35 s. Release and press again.',
  'radio.offToast': 'The radio is off: turn it on in Menu → Multiplayer',
  'radio.noMicToast': 'Radio without a microphone: listen only',
  'radio.badge': 'radio',
  'radio.badgeTitle': 'Has the radio on',
})
