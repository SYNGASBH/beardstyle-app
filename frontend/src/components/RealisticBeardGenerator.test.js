import { render, screen, waitFor } from '@testing-library/react';
import RealisticBeardGenerator from './RealisticBeardGenerator';
import useVisualizationStore from '../context/useVisualizationStore';

jest.mock('../services/api', () => ({ stylesAPI: { generateRealistic: jest.fn(), getGenerationConfig: () => Promise.resolve({ data: { neckPad: 0.05, maskBlur: 3, strength: 0.88, guidance_scale: 8 } }) } }));
jest.mock('../utils/generateBeardMask', () => ({ detectAndGenerateMask: jest.fn(), generateFallbackMask: jest.fn() }));

test('test mode never renders the style sketch as the after image', async () => {
  useVisualizationStore.setState({ imageUrl: '/assets/sketches/circle-beard.webp', isMock: true, isGenerating: false, error: null });
  render(<RealisticBeardGenerator style={{ slug: 'circle-beard', name: 'Circle Beard' }} userPhoto="data:image/jpeg;base64,me" />);
  await waitFor(() => expect(screen.getByText(/neckPad/)).toBeInTheDocument());
  expect(screen.queryByAltText(/vizualizacija/)).not.toBeInTheDocument();
  expect(document.querySelector('img[src="/assets/sketches/circle-beard.webp"]')).toBeNull();
  expect(screen.getByTestId('mock-placeholder')).toBeInTheDocument();
  expect(screen.queryByTitle('Preuzmi sliku')).not.toBeInTheDocument();
});
