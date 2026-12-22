// Reviewed corrections for legacy AI text. Match reconstructed prose, never a title.
export function repairPassage(text: string): string {
  return (
    text
      // Firestore can still contain fragments removed by the original browser formatter.
      .replace(
        'Scientists dev innovative eng systems to har solar po more effi during clo days.',
        'Scientists innovative systems to solar more effi during days.',
      )
      .replace(
        'Trees pr shade and cool the ar by absorb moisture and releas water. Furth, plants rem carbon d from the air through natural processes.',
        'Trees shade and cool the by absorb moisture and releas water. Furth, plants carbon from the air through natural processes.',
      )
      .replace(
        'Deep sea creatures often use glowing chemicals',
        'Deep-sea creatures often use glowing chemicals',
      )
      .replace(
        /Many organisms produce light (?:thrgh )?chical reactns invlving specl protns\. This stnge phenomenon/g,
        'Many organisms produce light through chemical reactions involving special proteins. This strange phenomenon',
      )
      .replace('greenhouse gas emisions', 'greenhouse gas emissions')
      .replace('living inside their tisues', 'living inside their tissues')
      .replace('This patern occurs because asphalt', 'This pattern occurs because asphalt')
      .replace(
        'and preventing natural cooling processes. Urban planners now implement',
        'and preventing natural cooling processes in densely populated neighborhoods. Urban planners now implement',
      )
      .replace('these avian travelers posess an internal', 'these avian travelers possess an internal')
      .replace('Specialized proteins caled cryptochromes', 'Specialized proteins called cryptochromes')
      .replace(
        'Urban planers design connected green corridors that alow migratory species to traverse dense metropolitan areas safely.',
        'Urban planners design connected green corridors that allow migratory species to travel safely between isolated habitats across densely populated metropolitan areas.',
      )
      .replace(
        'Scientists innovative systems to solar more effi during days. Advanced batery storage units then save excess power for nighttime usage.',
        'Engineers design innovative systems to capture more solar energy during daylight hours. Advanced battery storage units then save excess power for use at night.',
      )
      .replace(
        'Trees shade and cool the by absorb moisture and releas water. Furth, plants carbon from the air through natural processes.',
        'Trees shade sidewalks and cool the surrounding air by releasing water vapor through their leaves. Plants also absorb carbon dioxide from the air during photosynthesis.',
      )
  );
}

export function repairSentence(item: any) {
  if (
    item?.targetSentence === 'How long has the science library been closing so early on weeknights?' &&
    item.frameSuffix === '?' &&
    item.targetChunks?.join(' ') === 'how long has the science library been closing'
  ) {
    return {
      ...item,
      context: 'The science library closes at six every weekday now.',
      frameSuffix: 'so early on weeknights?',
    };
  }
  if (
    item?.targetSentence === 'several students found the room far more efficient than expected.' &&
    item.frameSuffix === 'to find it easily.'
  ) {
    const answer = 'Several students found the room far more easily than expected.';
    const rule = 'The comparative adverb phrase “far more easily than expected” modifies “found”.';
    const words = ['expected', 'the', 'more easily than', 'far', 'room', 'students', 'were', 'found'];
    return {
      ...item,
      framePrefix: 'Several',
      frameSuffix: '.',
      targetSentence: answer,
      answer,
      correctSentence: answer,
      grammarRule: rule,
      explanation: rule,
      words,
      scrambledWords: [...words],
      targetChunks: ['students', 'found', 'the', 'room', 'far', 'more easily than', 'expected'],
    };
  }
  return item;
}
