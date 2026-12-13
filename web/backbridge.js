
/* Bridge for the Android shell: Back button first closes overlays / goes up, then exits. */
window.loiqBack=function(){
  var ov=document.querySelector('#overlay');
  if(ov && !ov.hidden){document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));return true;}
  var b=document.querySelector('#appbar [data-do="back"]');
  if(b){b.click();return true;}
  var nav=document.querySelector('#nav [data-do="tab"][data-value="home"]');
  var homeTab=nav && nav.classList.contains('active');
  if(!homeTab && nav){nav.click();return true;}
  return false;
};
