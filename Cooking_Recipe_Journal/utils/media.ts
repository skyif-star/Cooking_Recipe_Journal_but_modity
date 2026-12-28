import { Directory, File, Paths } from 'expo-file-system';

export const copyMediaPermanently = async (
  tempUri: string,
  type: 'photo' | 'video'
): Promise<string> => {
  const folderName = type === 'video' ? 'recipe_videos' : 'recipe_photos';
  const extension = type === 'video' ? 'mp4' : 'jpg';
  const targetDir = new Directory(Paths.document, folderName);

  if (!targetDir.exists) {
    targetDir.create({ intermediates: true });
  }

  const fileName = `recipe_${Date.now()}.${extension}`;
  const source = new File(tempUri);
  const destination = new File(targetDir, fileName);

  await source.copy(destination);
  return destination.uri;
};

export const deleteMediaPermanently = (uri: string | null) => {
  if (!uri) return;

  const mediaDirectories = [
    new Directory(Paths.document, 'recipe_photos'),
    new Directory(Paths.document, 'recipe_videos'),
  ];
  const belongsToApp = mediaDirectories.some((directory) => {
    const directoryUri = directory.uri.endsWith('/')
      ? directory.uri
      : `${directory.uri}/`;
    return uri.startsWith(directoryUri);
  });

  if (!belongsToApp) return;

  const file = new File(uri);
  if (file.exists) {
    file.delete();
  }
};
