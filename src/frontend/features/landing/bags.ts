export type BagStatus = 'soon' | 'available';

export interface Bag {
  type: string;
  colour: string;
  cord: string;
  status: BagStatus;
  photo: string;
  link: string;
}

// Set to true on launch day. It switches the headlines, buttons and menu wording.
export const LAUNCHED = false;

export const SHOP_URL = 'https://www.sorvenestudio.com/shop';

export const BAGS: Bag[] = [
  { type: 'Laptop bag', colour: 'Taupe', cord: 'taupe', status: 'soon', photo: '', link: '' },
  { type: 'Sling', colour: 'Olive', cord: 'olive', status: 'soon', photo: '', link: '' },
  { type: 'Shoulder bag', colour: 'Cherry', cord: 'cherry', status: 'soon', photo: '', link: '' },
  { type: 'Laptop bag', colour: 'Black', cord: 'black', status: 'soon', photo: '', link: '' },
  { type: 'Tote', colour: 'Dark blue', cord: 'blue', status: 'soon', photo: '', link: '' },
  { type: 'Shoulder bag', colour: 'Tan', cord: 'tan', status: 'soon', photo: '', link: '' },
  { type: 'Sling', colour: 'Light brown', cord: 'lightbrown', status: 'soon', photo: '', link: '' },
  { type: 'Tote', colour: 'Cherry', cord: 'cherry', status: 'soon', photo: '', link: '' },
  { type: 'Laptop bag', colour: 'Dark brown', cord: 'darkbrown', status: 'soon', photo: '', link: '' },
  { type: 'Shoulder bag', colour: 'Black', cord: 'black', status: 'soon', photo: '', link: '' },
  { type: 'Tote', colour: 'Dark brown', cord: 'darkbrown', status: 'soon', photo: '', link: '' },
];
