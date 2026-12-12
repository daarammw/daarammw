// DAARA MMW — calcul des heures de prière (Touba), partagé par l'application et le script d'envoi.
(function (racine) {
  var JULLI = [
    { id: 'fajr', wo: 'Fajar', ar: 'الفجر' },
    { id: 'dhuhr', wo: 'Tisbaar', ar: 'الظهر' },
    { id: 'asr', wo: 'Tàkkusaan', ar: 'العصر' },
    { id: 'maghrib', wo: 'Timis', ar: 'المغرب' },
    { id: 'isha', wo: 'Gée', ar: 'العشاء' }
  ];
  var TOUBA = { lat: 14.8586, lng: -15.8836 };
  // dec : décalage en minutes par prière, réglé par les responsables (ex. { dhuhr: 60 }).
  function heuresJulli(adhan, jour, dec) {
    dec = dec || {};
    var p = new adhan.PrayerTimes(new adhan.Coordinates(TOUBA.lat, TOUBA.lng), jour, adhan.CalculationMethod.MuslimWorldLeague());
    var l = JULLI.map(function (j) { return { id: j.id, wo: j.wo, ar: j.ar, t: new Date(p[j.id].getTime() + (Number(dec[j.id]) || 0) * 60000) }; });
    return { liste: l, fenk: p.sunrise };
  }
  var api = { JULLI: JULLI, heuresJulli: heuresJulli };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else racine.DMMW_JULLI = api;
})(this);
