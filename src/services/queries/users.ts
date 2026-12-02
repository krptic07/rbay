import type { CreateUserAttrs } from '$services/types';
import { genId } from '$services/utils';
import { client } from '$services/redis';
import { usernameUniqueKey, usersKey } from '$services/keys';
import { usernamesKey } from '$services/keys';

export const getUserByUsername = async (username: string) => {
	const decimalId = await client.zScore(usernamesKey(), username);
	if (!decimalId) {
		throw new Error('User does not exist');
	}
	const id = decimalId.toString(16);
	const user = await client.hGetAll(usersKey(id));
	return deserialize(id, user);
};

export const getUserById = async (id: string) => {
	const user = await client.hGetAll(usersKey(id));

	return deserialize(id, user);
};

export const createUser = async (attrs: CreateUserAttrs) => {
	const id = genId();
	console.log(id, 'asd');
	const exists = await client.sIsMember(usernameUniqueKey(), attrs.username);

	if (exists) {
		throw new Error('username is taken');
	}

	await client.hSet(usersKey(id), serialize(attrs));
	await client.sAdd(usernameUniqueKey(), attrs.username);
	// we are adding the username and id in a sorted set, so that we can fetch the user by its username during signIn,
	//from the username sorted set we will get the id, and from that id, we will get the user profile
	await client.zAdd(usernamesKey(), {
		value: attrs.username,
		score: parseInt(id, 16) // because we can only store numbers as score and our genId() returns hexadecimal we convert it to decimal first
	});

	return id;
};

const serialize = (user: CreateUserAttrs) => {
	return {
		username: user.username,
		password: user.password
	};
};

const deserialize = (id: string, user: { [key: string]: string }) => {
	return {
		id: id,
		username: user.username,
		password: user.password
	};
};
