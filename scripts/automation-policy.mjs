export function automaticSuffocation(){
  return game.settings.get('oprpg-native','suffocationAutomation')===true;
}
export function automaticRegeneration(){return game.settings.get('oprpg-native','regenerationAutomation')!==false;}
