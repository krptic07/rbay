import { client } from '$services/redis';
import { deserialize } from './deserialize';
import { itemsIndexKey } from '$services/keys';

export const searchItems = async (term: string, size: number = 5) => {
	const cleaned = term
		.replaceAll(/[^a-zA-Z0-9 ]/g, '')
		.trim()
		.split(' ')
		.map((word) => (word ? `%${word}%` : ''))
		.join(' '); // this is for and operation

	//Look at cleaned and make sure it is valid
	if (cleaned === '') {
		return [];
	}

	const query = `(@name: (${cleaned}) => { $weight: 5.0}) | (@description: (${cleaned}))`;

	//Use the client to do an actual search

	// const results = await client.ft.search(itemsIndexKey(), cleaned, {
	// 	LIMIT: {
	// 		from: 0, //(offset)
	// 		size: size
	// 	}
	// });
	//putting cleaned directly because we want to do a full text search across all the available text fields inside of our index

	const results = await client.ft.search(itemsIndexKey(), query, {
		LIMIT: {
			from: 0, //(offset)
			size: size
		}
	});

	//Deserialize and return the serach results
	return results.documents.map(({ id, value }) => deserialize(id, value as any));
};
